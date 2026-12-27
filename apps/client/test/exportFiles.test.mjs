import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { contentOf, withFiles } from "../src/services/exportFiles.ts";

const files = (...names) => names.map((name) => ({ name, size: 1 }));
const namesOf = (chosen) => chosen.map(({ name }) => name);

describe("the files chosen for an import", () => {
  it("join those of the folder chosen before", () => {
    const extended = withFiles(
      [],
      files(
        "Streaming_History_Audio_2016.json",
        "Streaming_History_Audio_2024_9.json",
      ),
    );
    const both = withFiles(
      extended,
      files("StreamingHistory_music_0.json", "Playlist1.json"),
    );

    assert.deepEqual(contentOf(both), { extendedHistory: 2, accountData: 2 });
  });

  it("are those an import reads, among all those of the folders", () => {
    assert.deepEqual(
      namesOf(
        withFiles(
          [],
          files(
            ".DS_Store",
            "ReadMeFirst_ExtendedStreamingHistory.pdf",
            "Streaming_History_Video_2024.json",
            "StreamingHistory_podcast_0.json",
            "StreamingHistory_audiobook_0.json",
            "StreamingHistory_music_0.json",
            "StreamingHistory0.json",
            "Userdata.json",
            "YourLibrary.json",
          ),
        ),
      ),
      [
        "StreamingHistory_podcast_0.json",
        "StreamingHistory_audiobook_0.json",
        "StreamingHistory_music_0.json",
        "StreamingHistory0.json",
        "YourLibrary.json",
      ],
    );
  });

  it("are kept once when the same folder is chosen again", () => {
    const chosen = files("StreamingHistory_music_0.json");
    assert.equal(withFiles(chosen, chosen).length, 1);
  });

  it("are both kept when two exports give them the same name", () => {
    const [chosen] = files("StreamingHistory_music_0.json");
    assert.equal(withFiles([chosen], [{ ...chosen, size: 2 }]).length, 2);
  });
});
