const fs = require("fs");
const vm = require("vm");

describe("geometry/points3D", () => {
    let context;

    beforeEach(() => {
        // Load the browser scripts in the same global scope.
        context = vm.createContext({ Math, GL: { Mesh: class Mesh {} } });
        for (const script of [
            "../../editor/js/libs/gl-matrix-min",
            "../litegraph",
            "./geometry",
        ]) {
            vm.runInContext(
                fs.readFileSync(require.resolve(script), "utf8"),
                context
            );
        }

        // Same random numbers in every run.
        let seed = 1;
        jest.spyOn(Math, "random").mockImplementation(() => {
            seed = (seed * 48271) % 2147483647;
            return seed / 2147483647;
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("object_uniformly gives each triangle points in proportion to its area", () => {
        // Three separate triangles with areas 1, 2 and 5, starting at x = 0, 10 and 20.
        const mesh = new context.GL.Mesh();
        mesh.indexBuffers = {};
        mesh.vertexBuffers = {
            vertices: {
                data: new Float32Array([
                    0, 0, 0, 1, 0, 0, 0, 2, 0,
                    10, 0, 0, 12, 0, 0, 10, 2, 0,
                    20, 0, 0, 25, 0, 0, 20, 2, 0,
                ]),
            },
        };

        const n = 100000;
        const { generatePoints, OBJECT_UNIFORMLY } = context.LGraphPoints3D;
        const points = generatePoints(
            1, n, OBJECT_UNIFORMLY, null, null, false, mesh
        );

        const share = [0, 0, 0];
        for (let i = 0; i < n; ++i) {
            share[Math.floor(points[i * 3] / 10)] += 1 / n;
        }
        expect(share[0]).toBeCloseTo(1 / 8, 2);
        expect(share[1]).toBeCloseTo(2 / 8, 2);
        expect(share[2]).toBeCloseTo(5 / 8, 2);
    });
});
