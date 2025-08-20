import mongoose from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";
import slugify from "slugify";

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minLength: 3,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    excerpts: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
      minLength: 50,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tags: [
      { type: String, lowercase: true, trim: true }
    ],
    category: {
      type: String,
      trim: true,
    },
    thumbnail: {
      type: String,
      default: "/default-thumbnail.jpg",
    },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },
    accessLevel: {
      type: String,
      enum: ["free", "login", "subscription"],
      default: "free",
    },
    views: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Auto-generate slug from title if not provided
blogSchema.pre("validate", function (next) {
  if (!this.slug && this.title) {
    this.slug = slugify(this.title, { lower: true, strict: true });
  }
  next();
});

blogSchema.plugin(mongooseAggregatePaginate);

export const Blog = mongoose.model("Blog", blogSchema);