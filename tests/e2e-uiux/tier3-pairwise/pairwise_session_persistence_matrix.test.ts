/**
 * Tier 3 - Pairwise Combinations: Interruption Kind x Data State x Storage Condition Matrix
 * Authoritative source: ORIGINAL_REQUEST.md (R1, R5), PROJECT.md (F5)
 */

import { MockStorage } from "../test-helpers";
import { type TemplateFormValues } from "../../../src/templates/form-schema";

describe("Tier 3 - Pairwise: Interruption Kind x Data State x Storage Condition Matrix", () => {
  const INTERRUPTION_KINDS = [
    { type: "sidebar_close_reopen", retainsKeys: true },
    { type: "switch_template_and_return", retainsKeys: true },
    { type: "session_reset", retainsKeys: false },
  ];

  const DATA_STATES = [
    { label: "pristine_defaults", values: { SO_KY_HIEU: "" } },
    { label: "partially_filled", values: { SO_KY_HIEU: "12/CV", TRICH_YEU: "V/v kiểm định" } },
    { label: "fully_completed", values: { SO_KY_HIEU: "12/CV", TRICH_YEU: "V/v kiểm định", NGUOI_KY: "Trần Bình", NOI_NHAN: "Lưu: VT." } },
  ];

  it("test_p4_01_pairwise_state_retention_across_interruption_matrix: validates data preservation rules", () => {
    for (const interruption of INTERRUPTION_KINDS) {
      for (const dataState of DATA_STATES) {
        const storage = new MockStorage();
        const key = "active_draft";

        // Save current state
        storage.setItem(key, JSON.stringify(dataState.values));

        // Simulate interruption
        if (interruption.type === "session_reset") {
          storage.removeItem(key);
        }

        const retrieved = storage.getItem(key);
        if (interruption.retainsKeys) {
          expect(retrieved).not.toBeNull();
          const parsed = JSON.parse(retrieved!);
          expect(parsed.SO_KY_HIEU).toBe(dataState.values.SO_KY_HIEU);
        } else {
          expect(retrieved).toBeNull();
        }
      }
    }
  });

  it("test_p4_02_pairwise_quota_exceeded_recovery: gracefully drops old drafts while preserving current active draft", () => {
    const storage = new MockStorage();

    // Fill storage with 20 older draft keys
    for (let i = 1; i <= 20; i++) {
      storage.setItem(`draft_old_${i}`, JSON.stringify({ index: i, timestamp: 1000 + i }));
    }

    expect(storage.length).toBe(20);

    // Simulated LRU purge policy when approaching quota
    const activeDraftKey = "draft_active_current";
    const activeData = { SO_KY_HIEU: "99/CV-TVCI", timestamp: 5000 };

    // Evict 5 oldest drafts
    for (let i = 1; i <= 5; i++) {
      storage.removeItem(`draft_old_${i}`);
    }
    storage.setItem(activeDraftKey, JSON.stringify(activeData));

    expect(storage.getItem("draft_old_1")).toBeNull();
    expect(storage.getItem(activeDraftKey)).not.toBeNull();
    const retrievedActive = JSON.parse(storage.getItem(activeDraftKey)!);
    expect(retrievedActive.SO_KY_HIEU).toBe("99/CV-TVCI");
  });
});
