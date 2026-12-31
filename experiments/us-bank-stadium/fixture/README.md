# Stadium preflight

Run `npm ci` at the repository root. From `experiments/us-bank-stadium` run `sh fixture/build.sh` and `node fixture/check.mjs`. Build checks the C3 sources and package files against the baseline manifest. Chrome runs on loopback.

Three.js r187 and Blender 5.3.1 each exported two double-sided BLEND sheets, one emissive box and 1,000 linked seat proxies. Blender initially exported 1,000 nodes until the seats shared an Empty. Both corrected masters and six unchanged C3 results at 10, 50 and 200 m validated with zero errors and warnings. All retained one 1,000-instance batch, 28 unique triangles and four primitives. Chrome measured six draws and 12,020 submitted triangles in each scene pass. Two extra draws came from double-sided alpha rendering. Hiding seats reduced the masters to five draws and 20 triangles.

C3 kept the same geometry counts at all distances. Alpha triggers the geometry path for the entire file. This fixture verifies transport, basic visual behavior and batching. It does not establish full-stadium performance, correct sorting of intersecting glass shells, physical refraction or simplification quality.
