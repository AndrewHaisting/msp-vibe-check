# River · U.S. Bank Stadium master contract

Create an editable, high-fidelity stadium that a future artist can extend. A separate build pipeline handles delivery. Spend the authoring budget on architectural fidelity.

**Handoff.** Provide editable source, all required inputs, pinned tools and a repeatable build producing `output/master.glb`. Deliver a static, self-contained glTF 2.0 binary with triangle meshes, meters, Y up, +X toward plan east, −Z toward plan north. Put the field center at turf height at (0, 0, 0). The downtown prow is west (−X). Use plan orientation consistently. Geographic placement happens later.

**Inspection.** Expose a manageable set of top-level scene nodes for section toggles. Group by useful inspection boundaries such as envelope, roof, west entrance, seats and field. Choose your own names and internal organization. A single wrapper is fine. Preserve a common frame. No prescribed hierarchy, tiling, LODs or manual optimization hints.

**Materials.** Use metallic-roughness PBR with embedded PNG or JPEG and UV0/UV1. Use opaque surfaces for solid construction. For glazing and transparent roof cushions use thin, double-sided, non-overlapping BLEND surfaces with depth testing. Start around 0.24 alpha for tinted glass and 0.52 for milky roof film, then judge against references. These approximate transmission. Keep mullions and opaque roof areas separate. Use emissive color or maps for illuminated signage. The viewer supplies environment, sun and night bloom and switches emission off in daytime. No baked scene lighting, custom shaders, cameras or lights. Supported extensions are EXT_mesh_gpu_instancing, KHR_materials_emissive_strength, KHR_mesh_quantization and scalar KHR_materials_specular only. Bake UV transforms into coordinates.

**Repetition.** Share geometry. Use EXT_mesh_gpu_instancing batches for mass repetition, especially seats, with positive scales. Verify instance counts in the exported GLB and the viewer. Avoid thousands of separate draw calls or duplicated meshes. No byte or triangle quota.

**Acceptance.** Validate the GLB, open it in the supplied viewer and check all sides, inside and outside glazing, day/night, aerial silhouette and pedestrian details. Include matched screenshots and a report with rebuild steps, file size, unique and instanced geometry counts, viewer stats, assumptions, visual compromises, sources and rights. Report failures. Preserve source detail. No publication or integration.
