import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cleanTranscript } from "../lib/mic-audio";

describe("cleanTranscript", () => {
  it("keeps real search phrases", () => {
    assert.equal(cleanTranscript("  cozy funny 90s  "), "cozy funny 90s");
    assert.equal(cleanTranscript("Big Buck Bunny"), "Big Buck Bunny");
  });

  it("drops whisper-tiny silence hallucinations", () => {
    assert.equal(cleanTranscript("Thank you."), "");
    assert.equal(cleanTranscript("Thanks for watching."), "");
    assert.equal(cleanTranscript("you"), "");
  });
});
