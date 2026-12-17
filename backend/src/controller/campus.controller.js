const { prisma } = require("../lib/prisma");

const campusSelect = {
  id: true,
  name: true,
  subtitle: true,
  imageUrl: true,
  isActive: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
};

const normalizeCampus = (campus) => ({
  id: campus.id,
  name: campus.name,
  subtitle: campus.subtitle || null,
  imageUrl: campus.imageUrl || null,
  isActive: campus.isActive,
  sortOrder: campus.sortOrder,
  createdAt: campus.createdAt,
  updatedAt: campus.updatedAt,
});

// ═══════════════════════════════════════════
// GET /api/campuses  — public, active campuses for the mobile app
// ═══════════════════════════════════════════
exports.getCampuses = async (_req, res) => {
  try {
    const campuses = await prisma.campus.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: campusSelect,
    });

    res.set("Cache-Control", "no-store");
    return res.status(200).json(campuses.map(normalizeCampus));
  } catch (error) {
    console.error("❌ getCampuses error:", error);
    return res.status(500).json({ error: "Failed to fetch campuses" });
  }
};

// ═══════════════════════════════════════════
// GET /api/campuses/all  — admin, includes inactive
// ═══════════════════════════════════════════
exports.listAllCampuses = async (_req, res) => {
  try {
    const campuses = await prisma.campus.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: campusSelect,
    });

    return res.status(200).json({ data: campuses.map(normalizeCampus) });
  } catch (error) {
    console.error("❌ listAllCampuses error:", error);
    return res.status(500).json({ error: "Failed to fetch campuses" });
  }
};

// ═══════════════════════════════════════════
// POST /api/campuses  — admin create
// ═══════════════════════════════════════════
exports.createCampus = async (req, res) => {
  try {
    const { name, subtitle, imageUrl, isActive, sortOrder } = req.body || {};

    if (!name || String(name).trim() === "") {
      return res.status(400).json({ error: "Campus name is required" });
    }

    const campus = await prisma.campus.create({
      data: {
        name: String(name).trim(),
        subtitle: subtitle ? String(subtitle).trim() : null,
        imageUrl: imageUrl ? String(imageUrl).trim() : null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        sortOrder: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0,
      },
      select: campusSelect,
    });

    return res.status(201).json({ data: normalizeCampus(campus) });
  } catch (error) {
    if (error.code === "P2002") {
      return res
        .status(400)
        .json({ error: "A campus with this name already exists" });
    }
    console.error("❌ createCampus error:", error);
    return res.status(500).json({ error: "Failed to create campus" });
  }
};

// ═══════════════════════════════════════════
// PATCH /api/campuses/:id  — admin update
// ═══════════════════════════════════════════
exports.updateCampus = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, subtitle, imageUrl, isActive, sortOrder } = req.body || {};

    const existing = await prisma.campus.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "Campus not found" });
    }

    const data = {};
    if (name !== undefined) {
      if (String(name).trim() === "") {
        return res.status(400).json({ error: "Campus name cannot be empty" });
      }
      data.name = String(name).trim();
    }
    if (subtitle !== undefined) {
      data.subtitle = subtitle ? String(subtitle).trim() : null;
    }
    if (imageUrl !== undefined) {
      data.imageUrl = imageUrl ? String(imageUrl).trim() : null;
    }
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (sortOrder !== undefined && Number.isFinite(Number(sortOrder))) {
      data.sortOrder = Number(sortOrder);
    }

    const campus = await prisma.campus.update({
      where: { id },
      data,
      select: campusSelect,
    });

    return res.status(200).json({ data: normalizeCampus(campus) });
  } catch (error) {
    if (error.code === "P2002") {
      return res
        .status(400)
        .json({ error: "A campus with this name already exists" });
    }
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Campus not found" });
    }
    console.error("❌ updateCampus error:", error);
    return res.status(500).json({ error: "Failed to update campus" });
  }
};

// ═══════════════════════════════════════════
// DELETE /api/campuses/:id  — admin delete
// ═══════════════════════════════════════════
exports.deleteCampus = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.campus.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "Campus not found" });
    }

    // Safety: don't remove a campus that sellers still reference.
    const sellerCount = await prisma.sellerProfile.count({
      where: { campus: existing.name },
    });
    if (sellerCount > 0) {
      return res.status(400).json({
        error: `Cannot delete "${existing.name}" — ${sellerCount} seller(s) still use this campus. Reassign them first.`,
      });
    }

    await prisma.campus.delete({ where: { id } });

    return res.status(200).json({ message: "Campus deleted", id });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Campus not found" });
    }
    console.error("❌ deleteCampus error:", error);
    return res.status(500).json({ error: "Failed to delete campus" });
  }
};
