# oven · four-master baseline

Run `npm run oven -- all 200 50 10` from the repository root. Results measured on December 31, 2026 with Node 24.21.0 and unmodified C3. Each row is one independently compiled GLB. The distance sets a global error tolerance. Counts include placed instances. File sizes exclude transport compression.

| Master | Distance in meters | Bytes | Placed triangles | Validation warnings |
| --- | ---: | ---: | ---: | ---: |
| grain-belt-three | 200 | 1,398,932 | 9,899 | 0 |
| grain-belt-three | 50 | 7,151,416 | 328,852 | 0 |
| grain-belt-three | 10 | 15,858,488 | 1,005,022 | 0 |
| grain-belt-blender | 200 | 1,232,352 | 9,896 | 0 |
| grain-belt-blender | 50 | 9,545,340 | 182,960 | 0 |
| grain-belt-blender | 10 | 20,762,864 | 697,489 | 0 |
| stadium-three | 200 | 41,343,344 | 2,972,054 | 17 |
| stadium-three | 50 | 50,396,336 | 9,168,731 | 18 |
| stadium-three | 10 | 56,695,016 | 14,673,816 | 18 |
| stadium-blender | 200 | 118,538,872 | 3,777,207 | 24 |
| stadium-blender | 50 | 121,017,524 | 6,121,032 | 36 |
| stadium-blender | 10 | 130,376,692 | 7,970,143 | 41 |

All twelve compiled files passed glTF validation with zero errors. The results do not establish visual equivalence or smooth streaming. The sign vote records apply only to those signs. No blind review of the compiled overnight stadiums has taken place.

Both stadiums retain millions of triangles at 200 m. C3 selects its geometry path for an entire asset when it detects non-opaque materials. Keep this result as the reference for future spatial work. The initial smaller stadiums in the [first transfer](us-bank-stadium/transfer/RESULTS.md) are outside this four-master library.

## Reproduction

All four archived masters restored exactly in a clean snapshot. Both Three.js generators and the stadium Blender generator reproduced the archived GLBs byte for byte locally. The Blender sign export had four different tangent components with absolute differences below 0.00011. Its glTF JSON, positions, topology and all embedded images matched. Use the checked-in compressed snapshots for controlled comparisons.
