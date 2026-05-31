import { Router, Request, Response } from "express";
import Blog from "../models/Blog";
import { upload, fileToBase64DataUri } from "../middleware/upload";

const router = Router();

// ═══════════════════════════════════════════════════════════════════════════════
// PUBLIC ENDPOINTS (no auth required — mounted before auth middleware)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * GET /api/blogs
 * Fetch a paginated list of published blog posts. Optional category filter.
 */
router.get("/", async (req: Request, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 9);
    const category = req.query.category as string | undefined;

    // Filter criteria: must be published
    const filter: Record<string, any> = { published: true };
    if (category && category !== "All") {
      filter.category = category;
    }

    const total = await Blog.countDocuments(filter);
    const posts = await Blog.find(filter)
      .sort({ publishedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      posts,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    console.error("Error in GET /api/blogs:", error);
    res.status(500).json({ error: "Failed to fetch blogs." });
  }
});

/**
 * GET /api/blogs/all
 * Fetch ALL blog posts (published + unpublished) for admin panel.
 */
router.get("/all", async (_req: Request, res: Response): Promise<void> => {
  try {
    const posts = await Blog.find({})
      .sort({ createdAt: -1 });

    res.json({ posts });
  } catch (error: any) {
    console.error("Error in GET /api/blogs/all:", error);
    res.status(500).json({ error: "Failed to fetch all blogs." });
  }
});

/**
 * GET /api/blogs/:slug
 * Fetch a single blog post by its SEO slug.
 */
router.get("/:slug", async (req: Request, res: Response): Promise<void> => {
  try {
    const { slug } = req.params;
    const post = await Blog.findOne({ slug, published: true });

    if (!post) {
      res.status(404).json({ error: "Blog post not found." });
      return;
    }

    res.json(post);
  } catch (error: any) {
    console.error("Error in GET /api/blogs/:slug:", error);
    res.status(500).json({ error: "Failed to fetch blog post." });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// PROTECTED ENDPOINTS (auth validated by global API key middleware)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * POST /api/blogs
 * Create a new blog post with optional image upload.
 * Accepts multipart/form-data.
 */
router.post(
  "/",
  upload.single("coverImage"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const {
        title,
        slug,
        excerpt,
        content,
        category,
        author,
        published,
        publishedAt,
        seoTitle,
        seoDescription,
        tags,
        keywords,
      } = req.body;

      if (!title || !excerpt || !content || !category || !author) {
        res.status(400).json({
          error:
            "Missing required fields: title, excerpt, content, category, author are required.",
        });
        return;
      }

      // Handle cover image — either from file upload or from body
      let coverImage: string | undefined;
      if (req.file) {
        coverImage = fileToBase64DataUri(req.file);
      } else if (req.body.coverImageUrl) {
        coverImage = req.body.coverImageUrl;
      }

      // Parse tags and keywords from comma-separated strings
      const parsedTags = tags
        ? typeof tags === "string"
          ? tags
              .split(",")
              .map((t: string) => t.trim())
              .filter(Boolean)
          : tags
        : [];

      const parsedKeywords = keywords
        ? typeof keywords === "string"
          ? keywords
              .split(",")
              .map((k: string) => k.trim())
              .filter(Boolean)
          : keywords
        : [];

      const newBlog = new Blog({
        title,
        slug,
        excerpt,
        content,
        category,
        author,
        coverImage,
        published: published !== undefined ? published === "true" || published === true : true,
        publishedAt: publishedAt || new Date(),
        seoTitle,
        seoDescription,
        tags: parsedTags,
        keywords: parsedKeywords,
      });

      const saved = await newBlog.save();
      res.status(201).json(saved);
    } catch (error: any) {
      console.error("Error in POST /api/blogs:", error);
      if (error.code === 11000) {
        res
          .status(400)
          .json({ error: "A blog post with this slug or title already exists." });
        return;
      }
      res.status(500).json({ error: "Failed to create blog post." });
    }
  }
);

/**
 * DELETE /api/blogs/:id
 * Delete a blog post by MongoDB _id.
 */
router.delete("/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deleted = await Blog.findByIdAndDelete(id);

    if (!deleted) {
      res.status(404).json({ error: "Blog post not found." });
      return;
    }

    res.json({ message: "Blog post deleted successfully.", id });
  } catch (error: any) {
    console.error("Error in DELETE /api/blogs/:id:", error);
    res.status(500).json({ error: "Failed to delete blog post." });
  }
});

export default router;
