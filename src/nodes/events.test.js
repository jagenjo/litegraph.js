const fs = require("fs");
const vm = require("vm");

describe("events/waitAll", () => {
    let node;

    beforeEach(() => {
        // Load both browser scripts in the same global scope.
        const context = vm.createContext({});
        for (const script of ["../litegraph", "./events"]) {
            vm.runInContext(fs.readFileSync(require.resolve(script), "utf8"), context);
        }
        node = context.LiteGraph.createNode("events/waitAll");
        node.triggerSlot = jest.fn();
    });

    test("waits for both inputs and resets after each round", () => {
        node.onAction("", null, {}, 0);
        expect(node.triggerSlot).not.toHaveBeenCalled();
        node.onAction("", null, {}, 1);
        expect(node.triggerSlot).toHaveBeenCalledTimes(1);

        node.onAction("", null, {}, 1);
        expect(node.triggerSlot).toHaveBeenCalledTimes(1);
        node.onAction("", null, {}, 0);
        expect(node.triggerSlot).toHaveBeenCalledTimes(2);
    });

    test("remembers a later input while waiting for an added third input", () => {
        node.addInput("", node.inputs[0].type);
        node.onAction("", null, {}, 1);
        node.onAction("", null, {}, 0);
        expect(node.triggerSlot).not.toHaveBeenCalled();
        node.onAction("", null, {}, 2);
        expect(node.triggerSlot).toHaveBeenCalledWith(0);
    });
});
