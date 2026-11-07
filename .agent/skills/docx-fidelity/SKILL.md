---
name: docx-fidelity
description: Use when inspecting, generating, importing, exporting, or validating DOCX files where the original Word template, OpenXML structures, or A4 visual parity must be preserved.
---

# DOCX Fidelity

Use this skill for template based DOCX work in the Word Add-in and `web_app`.

- Treat the original DOCX template as canonical source data. Do not modify, regenerate, or replace a source template unless the user explicitly asks for that change.
- Keep inspection and generated output separate from source templates. Work on a copy when mutation is authorized, and compare the resulting package with its source.
- Preserve OpenXML parts that affect Word behavior: relationships, styles, numbering, section breaks, page size and margins, headers and footers, tables, images, and content controls. Do not save an official template through `python-docx` without first checking whether it would drop unsupported parts.
- For fidelity checks, render the source and output to pages at the same A4 size, orientation, and scale. Inspect every page and compare pagination, margins, tables, controls, and typography. Record rendering limitations when LibreOffice or Poppler differs from Word.
- Treat web app DOCX import/export as a separate conversion workflow. Check the supported feature set and describe any loss; do not claim perfect round trips without representative visual evidence.
- Use the `doc` and `pdf` skills for document reading and page rendering. Keep temporary renders outside canonical template folders and remove only task-created outputs after review.
- Consult `design.md` sections 4.3 and 5.2 before changing template or DOCX workflow behavior. Do not infer that similar Word Add-in and web app features share an implementation.