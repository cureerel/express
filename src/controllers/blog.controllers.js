import { Blog } from "../models/blog.models.js";
import { User } from "../models/user.models.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const createPost = asyncHandler(async (req, res) => {
  const {
    title,
    excerpts,
    content,
    tags,
    category,
    readTime,
    slug,
    status,
    accessLevel,
    thumbnail,
  } = req.body;

  if (!title?.trim() || !excerpts?.trim() || !content?.trim()) {
    throw new ApiError(400, "Title, excerpts, and content are required");
  }

  if (!req.user?._id) {
    throw new ApiError(401, "Unauthorized - Please login to create a post");
  }

  const blog = new Blog({
    title: title.trim(),
    excerpts: excerpts.trim(),
    content: content, // Preserve line breaks
    author: req.user._id,
    tags: Array.isArray(tags) ? tags : [],
    category: category?.trim() || "Other",
    thumbnail: thumbnail?.trim() || "",
    readTime: readTime?.trim() || "",
    slug:
      slug?.trim() ||
      title
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, ""),
    status: status || "draft",
    accessLevel: accessLevel || "free",
  });

  await blog.save();

  const populatedBlog = await Blog.findById(blog._id).populate(
    "author",
    "fullname avatar username"
  );
  const blogObj = populatedBlog.toObject();
  const responseData = {
    ...blogObj,
    authorId: blogObj.author._id,
    author: blogObj.author.username || blogObj.author.fullname,
    authorImg: blogObj.author.avatar || "/images/fallback.jpg",
  };
  delete responseData.__v;
  delete responseData.author._id;
  delete responseData.author.fullname;
  delete responseData.author.avatar;
  delete responseData.author.username;

  return res
    .status(201)
    .json(new ApiResponse(201, responseData, "Blog post created successfully"));
});

const updatePost = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    title,
    excerpts,
    content,
    slug,
    tags,
    category,
    thumbnail,
    status,
    accessLevel,
    readTime,
  } = req.body;

  if (!title?.trim() || !excerpts?.trim() || !content?.trim()) {
    throw new ApiError(400, "Title, excerpts, and content are required");
  }

  if (!req.user?._id) {
    throw new ApiError(401, "Unauthorized - Please login to update a post");
  }

  const blog = await Blog.findById(id);
  if (!blog) {
    throw new ApiError(404, "Blog not found");
  }

  if (blog.author.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Forbidden - You can only update your own posts");
  }

  blog.title = title.trim();
  blog.excerpts = excerpts.trim();
  blog.content = content; // Preserve line breaks
  blog.slug = slug?.trim() || blog.slug;
  blog.tags = Array.isArray(tags) ? tags : blog.tags;
  blog.category = category?.trim() || blog.category;
  blog.thumbnail = thumbnail?.trim() || blog.thumbnail;
  blog.status = status || blog.status;
  blog.accessLevel = accessLevel || blog.accessLevel;
  blog.readTime = readTime?.trim() || blog.readTime;
  blog.updatedAt = Date.now();

  await blog.save();

  const populatedBlog = await Blog.findById(id).populate(
    "author",
    "fullname avatar username"
  );
  const blogObj = populatedBlog.toObject();
  const responseData = {
    ...blogObj,
    authorId: blogObj.author._id,
    author: blogObj.author.username || blogObj.author.fullname,
    authorImg: blogObj.author.avatar || "/images/fallback.jpg",
  };
  delete responseData.__v;
  delete responseData.author._id;
  delete responseData.author.fullname;
  delete responseData.author.avatar;
  delete responseData.author.username;

  return res
    .status(200)
    .json(new ApiResponse(200, responseData, "Blog post updated successfully"));
});

const getBlogBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;

  const blog = await Blog.findOne({ slug }).populate(
    "author",
    "fullname avatar username"
  );
  if (!blog) {
    throw new ApiError(404, "Blog not found");
  }

  const blogObj = blog.toObject();
  const responseData = {
    ...blogObj,
    authorId: blogObj.author._id,
    author: blogObj.author.username || blogObj.author.fullname,
    authorImg: blogObj.author.avatar || "/images/fallback.jpg",
  };
  delete responseData.__v;
  delete responseData.author._id;
  delete responseData.author.fullname;
  delete responseData.author.avatar;
  delete responseData.author.username;

  return res
    .status(200)
    .json(new ApiResponse(200, responseData, "Blog fetched successfully"));
});

const getBlogById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const blog = await Blog.findById(id).populate(
    "author",
    "fullname avatar username"
  );
  if (!blog) {
    throw new ApiError(404, "Blog not found");
  }

  const blogObj = blog.toObject();
  const responseData = {
    ...blogObj,
    authorId: blogObj.author._id,
    author: blogObj.author.username || blogObj.author.fullname,
    authorImg: blogObj.author.avatar || "/images/fallback.jpg",
  };
  delete responseData.__v;
  delete responseData.author._id;
  delete responseData.author.fullname;
  delete responseData.author.avatar;
  delete responseData.author.username;

  return res
    .status(200)
    .json(new ApiResponse(200, responseData, "Blog fetched successfully"));
});

const getUserBlogs = asyncHandler(async (req, res) => {
  if (!req.user?._id) {
    throw new ApiError(401, "Unauthorized - Please login to view your blogs");
  }

  const blogs = await Blog.find({ author: req.user._id }).populate(
    "author",
    "fullname avatar username"
  );
  const formattedBlogs = blogs.map((blog) => {
    const blogObj = blog.toObject();
    return {
      ...blogObj,
      authorId: blogObj.author._id,
      author: blogObj.author.username || blogObj.author.fullname,
      authorImg: blogObj.author.avatar || "/images/fallback.jpg",
      __v: undefined,
      author: {
        _id: undefined,
        fullname: undefined,
        avatar: undefined,
        username: undefined,
      },
    };
  });

  return res
    .status(200)
    .json(
      new ApiResponse(200, formattedBlogs, "User blogs fetched successfully")
    );
});

const searchBlogs = asyncHandler(async (req, res) => {
  const { q } = req.query;

  if (!q?.trim()) {
    console.log("Search query missing or empty");
    throw new ApiError(400, "Search query is required");
  }

  const searchRegex = new RegExp(q.trim(), "i");
  console.log(`Searching blogs with title matching: ${q}`);

  const blogs = await Blog.find({ title: searchRegex }).populate(
    "author",
    "fullname avatar username"
  );
  console.log(`Found ${blogs.length} blogs for query "${q}"`);

  const formattedBlogs = blogs.map((blog) => {
    const blogObj = blog.toObject();
    return {
      ...blogObj,
      authorId: blogObj.author._id,
      author: blogObj.author.username || blogObj.author.fullname,
      authorImg: blogObj.author.avatar || "/images/fallback.jpg",
      __v: undefined,
      author: {
        _id: undefined,
        fullname: undefined,
        avatar: undefined,
        username: undefined,
      },
    };
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        formattedBlogs,
        `Found ${formattedBlogs.length} blogs`
      )
    );
});

const incrementBlogViews = asyncHandler(async (req, res) => {
  const { slug } = req.params;

  // Find and increment views
  const blog = await Blog.findOneAndUpdate(
    { slug, status: "published", accessLevel: "free" },
    { $inc: { views: 1 } },
    { new: true, select: "views" }
  );

  if (!blog) {
    return res
      .status(404)
      .json(
        new ApiResponse(
          404,
          null,
          `Blog post with slug "${slug}" not found`,
          false
        )
      );
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { views: blog.views },
        "Views incremented successfully"
      )
    );
});

const getFreePublishedBlogs = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const skip = (page - 1) * limit;

  const filter = {
    accessLevel: "free",
    status: "published",
  };

  const [total, blogs] = await Promise.all([
    Blog.countDocuments(filter),
    Blog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("author", "fullname avatar") // populate author fullname and avatar
      .lean(), // convert to plain objects for manipulation if needed
  ]);

  // Optional: If you want to replace author object with fullname string only, you can map:
  const blogsFormatted = blogs.map((blog) => ({
    ...blog,
    author: blog.author?.fullname || "Unknown Author",
    authorImg: blog.author?.avatar || "/images/fallback.jpg", // optional author avatar fallback
  }));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        total,
        page,
        limit,
        blogs: blogsFormatted,
      },
      "Free and published blogs fetched successfully"
    )
  );
});

export {
  createPost,
  updatePost,
  getFreePublishedBlogs,
  getBlogBySlug,
  getBlogById,
  incrementBlogViews,
  getUserBlogs,
  searchBlogs,
};
