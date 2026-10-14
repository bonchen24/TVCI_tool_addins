import { supportsDesktopPageSetup } from './page-formatting.service';

const POINTS_PER_MM = 72 / 25.4;
const mmToPoints = (mm: number) => mm * POINTS_PER_MM;

type OoxmlElement = {
    name: string;
    attributes: string;
    content: string;
    selfClosing: boolean;
    remainder: string;
};

function readOoxmlElement(xml: string, localName: string): OoxmlElement | null {
    const openingTag = new RegExp(`^<((?:[A-Za-z_][\\w.-]*:)?${localName})(?=[\\s/>])([^<>]*?)(/?)>`).exec(xml);
    if (!openingTag) return null;

    const name = openingTag[1];
    const attributes = openingTag[2];
    const selfClosing = openingTag[3] === '/';
    if (selfClosing) {
        return {
            name,
            attributes,
            content: '',
            selfClosing: true,
            remainder: xml.slice(openingTag[0].length),
        };
    }

    const contentStart = openingTag[0].length;
    const closingTag = `</${name}>`;
    const closingIndex = xml.indexOf(closingTag, contentStart);
    if (closingIndex < 0) return null;

    const contentEnd = closingIndex;
    const afterClosing = contentEnd + closingTag.length;
    return {
        name,
        attributes,
        content: xml.slice(contentStart, contentEnd),
        selfClosing: false,
        remainder: xml.slice(afterClosing),
    };
}

function hasOnlyAllowedOoxmlAttributes(attributes: string, allowXmlSpace = false): boolean {
    let remaining = attributes;
    const attributePattern = /\s*([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
    const allowedMetadata = new Set(['w:rsidR', 'w:rsidRDefault', 'w14:paraId', 'w14:textId']);

    while (remaining.trim()) {
        const leadingWhitespace = remaining.match(/^\s*/)?.[0].length ?? 0;
        remaining = remaining.slice(leadingWhitespace);
        attributePattern.lastIndex = 0;
        const match = attributePattern.exec(remaining);
        if (!match) return false;

        const name = match[1];
        const value = match[2] ?? match[3] ?? '';
        const isNamespace = name === 'xmlns' || name.startsWith('xmlns:');
        const isSafeMetadata = allowedMetadata.has(name) && /^[\da-f]{8}$/i.test(value);
        const isXmlSpace = allowXmlSpace && name === 'xml:space' && (value === 'preserve' || value === 'default');
        if (!isNamespace && !isSafeMetadata && !isXmlSpace) return false;

        remaining = remaining.slice(match[0].length);
    }
    return true;
}

function isSafeEmptyParagraphOoxml(ooxml: string): boolean {
    // Paragraph OOXML can be returned alone or inside Word's Flat OPC package. In either case,
    // only a single paragraph made exclusively of empty text runs is eligible for deletion.
    if (ooxml.includes('<!--') || ooxml.includes('<![CDATA[')) return false;
    const paragraphTags = [...ooxml.matchAll(/<((?:[A-Za-z_][\w.-]*:)?p)(?=[\s/>])([^<>]*?)(\/?)>/g)];
    if (paragraphTags.length !== 1) return false;

    const paragraphTag = paragraphTags[0];
    const paragraphName = paragraphTag[1];
    const paragraphAttributes = paragraphTag[2];
    const paragraphIsSelfClosing = paragraphTag[3] === '/';
    if (!hasOnlyAllowedOoxmlAttributes(paragraphAttributes)) return false;
    if (paragraphIsSelfClosing) return true;

    const paragraphStart = paragraphTag.index! + paragraphTag[0].length;
    const closingParagraph = `</${paragraphName}>`;
    const paragraphEnd = ooxml.indexOf(closingParagraph, paragraphStart);
    if (paragraphEnd < 0) return false;

    let remaining = ooxml.slice(paragraphStart, paragraphEnd);
    while (remaining.trim()) {
        const run = readOoxmlElement(remaining.trimStart(), 'r');
        if (!run || !hasOnlyAllowedOoxmlAttributes(run.attributes)) return false;

        if (!run.selfClosing && run.content.trim()) {
            const text = readOoxmlElement(run.content.trim(), 't');
            if (
                !text ||
                !hasOnlyAllowedOoxmlAttributes(text.attributes, true) ||
                text.content !== '' ||
                text.remainder.trim() !== ''
            ) {
                return false;
            }
        }
        remaining = run.remainder;
    }
    return true;
}

export async function applyA4Margins(): Promise<void> {
    if (!supportsDesktopPageSetup()) {
        throw new Error('Word hiện tại chưa hỗ trợ PageSetup API.');
    }
    await Word.run(async (context) => {
        const sections = context.document.sections;
        sections.load('items');
        await context.sync();
        
        for (const section of sections.items) {
            const setup = section.pageSetup;
            setup.paperSize = 'A4' as Word.PaperSize;
            setup.topMargin = mmToPoints(20);
            setup.bottomMargin = mmToPoints(20);
            setup.leftMargin = mmToPoints(30);
            setup.rightMargin = mmToPoints(15);
        }
        await context.sync();
    });
}

export async function autoFitTableToWindow(): Promise<boolean> {
    return Word.run(async (context) => {
        const selection = context.document.getSelection();
        const selectedTables = selection.tables;
        selectedTables.load('items');
        await context.sync();

        let table: Word.Table | undefined;
        if (selectedTables.items.length === 1) {
            table = selectedTables.items[0];
        } else if (selectedTables.items.length === 0) {
            try {
                const parentTable = selection.parentTableOrNullObject;
                if (!parentTable) return false;
                parentTable.load('isNullObject');
                await context.sync();
                if (!parentTable.isNullObject) table = parentTable;
            } catch {
                return false;
            }
        }

        if (!table) return false;
        table.autoFitWindow();
        await context.sync();
        return true;
    });
}

/** Deletes only provably empty trailing paragraphs and returns the number of paragraphs deleted. */
export async function cleanBlankPagesSafe(): Promise<number> {
    return Word.run(async (context) => {
        const paragraphs = context.document.body.paragraphs;
        paragraphs.load('items');
        await context.sync();

        let deletedCount = 0;
        let remainingCount = paragraphs.items.length;

        // Only remove trailing paragraphs when Word exposes enough structure to prove they are plain and empty.
        for (let i = paragraphs.items.length - 1; i >= 0; i--) {
            if (remainingCount <= 1) break;
            const p = paragraphs.items[i];

            let parentTable: Word.Table;
            let parentContentControl: Word.ContentControl;
            let ooxml: OfficeExtension.ClientResult<string>;
            try {
                if (typeof p.getOoxml !== 'function') break;
                parentTable = p.parentTableOrNullObject;
                parentContentControl = p.parentContentControlOrNullObject;
                if (!parentTable?.load || !parentContentControl?.load) break;

                p.load('text');
                parentTable.load('isNullObject');
                parentContentControl.load('isNullObject');
                ooxml = p.getOoxml();
                await context.sync();

                if (
                    typeof p.text !== 'string' ||
                    p.text !== '' ||
                    !parentTable.isNullObject ||
                    !parentContentControl.isNullObject ||
                    typeof ooxml.value !== 'string' ||
                    !isSafeEmptyParagraphOoxml(ooxml.value)
                ) break;
            } catch {
                break;
            }

            p.delete();
            await context.sync();
            deletedCount++;
            remainingCount--;
        }
        return deletedCount;
    });
}

export async function isolateTableLandscape(): Promise<void> {
    // This is a placeholder for the more complex logic to isolate a table in landscape
    // It requires adding section breaks before and after the table.
    throw new Error('Not implemented yet');
}
