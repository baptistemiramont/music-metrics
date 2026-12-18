import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readListOrder, sortByColumn } from "../src/services/listOrder.ts";

// The columns of the top songs, each with the way it sorts first.
const columns = { rank: "asc", name: "asc", count: "desc" };

describe("the column a list is sorted by", () => {
  it("sorts by a column the way it sorts first", () => {
    const byRank = { sort: "rank", order: "asc" };

    assert.deepEqual(sortByColumn(byRank, "count", columns), {
      sort: "count",
      order: "desc",
    });
    assert.deepEqual(sortByColumn(byRank, "name", columns), {
      sort: "name",
      order: "asc",
    });
  });

  it("turns the list the other way on its own column", () => {
    const mostListened = { sort: "count", order: "desc" };

    assert.deepEqual(sortByColumn(mostListened, "count", columns), {
      sort: "count",
      order: "asc",
    });
  });
});

describe("the order a list reads from its address", () => {
  const read = (query) => readListOrder(new URLSearchParams(query), columns);

  it("is by its first column the way it sorts first, unsearched", () => {
    assert.deepEqual(read(""), {
      sort: "rank",
      order: "asc",
      search: "",
      genre: "",
    });
  });

  it("reads the column, the way and the search", () => {
    assert.deepEqual(read("sort=count&order=asc&q=zaz"), {
      sort: "count",
      order: "asc",
      search: "zaz",
      genre: "",
    });
  });

  it("reads the genre the list is narrowed to", () => {
    assert.deepEqual(read("q=zaz&genre=chanson+fran%C3%A7aise"), {
      sort: "rank",
      order: "asc",
      search: "zaz",
      genre: "chanson française",
    });
  });

  it("sorts an unknown column or way as by default", () => {
    assert.deepEqual(read("sort=genres&order=up"), {
      sort: "rank",
      order: "asc",
      search: "",
      genre: "",
    });
    assert.deepEqual(read("sort=count&order=up"), {
      sort: "count",
      order: "desc",
      search: "",
      genre: "",
    });
  });
});
