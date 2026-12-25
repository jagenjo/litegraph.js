const fs = require("fs");
const path = require("path");
const vm = require("vm");

describe("Subgraph clone with UUIDs", () => {
    let LiteGraph;

    beforeEach(() => {
        jest.resetModules();
        require("../litegraph");
        LiteGraph = globalThis.LiteGraph;
        const baseFile = path.join(__dirname, "base.js");
        vm.runInNewContext(fs.readFileSync(baseFile, "utf8"), { LiteGraph }, { filename: baseFile });
        LiteGraph.use_uuids = true;

        function Add() {
            this.addInput("a", "number");
            this.addOutput("sum", "number");
        }
        Add.title = "Add";
        LiteGraph.registerNodeType("test/add", Add);
    });

    afterEach(() => {
        LiteGraph.use_uuids = false;
    });

    test("reassigns UUIDs recursively in nested subgraphs", () => {
        const outer = LiteGraph.createNode("graph/subgraph");
        const inner = LiteGraph.createNode("graph/subgraph");
        outer.subgraph.add(inner);

        const nodeA = LiteGraph.createNode("test/add");
        const nodeB = LiteGraph.createNode("test/add");
        inner.subgraph.add(nodeA);
        inner.subgraph.add(nodeB);
        expect(nodeA.connect(0, nodeB, 0)).toBeTruthy();

        const originalLinkIDs = Object.keys(inner.subgraph.links);
        expect(originalLinkIDs).toHaveLength(1);
        const originalIDs = [inner.id, nodeA.id, nodeB.id, ...originalLinkIDs];

        const cloned = outer.clone();
        expect(cloned).not.toBeNull();
        expect(inner.id).toBe(originalIDs[0]);
        expect(nodeA.id).toBe(originalIDs[1]);
        expect(nodeB.id).toBe(originalIDs[2]);
        expect(Object.keys(inner.subgraph.links)).toEqual(originalLinkIDs);

        const clonedInner = cloned.subgraph._nodes[0];
        expect(clonedInner.type).toBe("graph/subgraph");
        const clonedNodes = clonedInner.subgraph._nodes;
        expect(clonedNodes).toHaveLength(2);

        const clonedLinkIDs = Object.keys(clonedInner.subgraph.links);
        expect(clonedLinkIDs).toHaveLength(1);
        const clonedIDs = [
            clonedInner.id,
            ...clonedNodes.map((node) => node.id),
            ...clonedLinkIDs,
        ];
        expect(new Set(clonedIDs).size).toBe(clonedIDs.length);
        for (const id of originalIDs) {
            expect(clonedIDs).not.toContain(id);
        }

        const clonedLink = clonedInner.subgraph.links[clonedLinkIDs[0]];
        expect(clonedLink).toBeTruthy();
        expect(clonedLink.origin_id).toBe(clonedNodes[0].id);
        expect(clonedLink.target_id).toBe(clonedNodes[1].id);
        expect(clonedNodes[0].outputs[0].links).toEqual([clonedLink.id]);
        expect(clonedNodes[1].inputs[0].link).toBe(clonedLink.id);
    });
});