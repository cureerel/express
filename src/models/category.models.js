import mongoose from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
      minlength: [2, "Category name must be at least 2 characters"],
      maxlength: [12, "Category name cannot exceed 12 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      maxlength: [200, "Description cannot exceed 200 characters"],
      trim: true,
    },
    color: {
      type: String,
      default: "#3b82f6", // Default blue color
      match: [
        /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/,
        "Please provide a valid hex color code",
      ],
    },
    icon: {
      type: String,
      trim: true,
      maxlength: [50, "Icon name cannot exceed 50 characters"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    postCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    order: {
      type: Number,
      default: 0,
    },
    // SEO fields
    metaTitle: {
      type: String,
      maxlength: [60, "Meta title cannot exceed 60 characters"],
      trim: true,
    },
    metaDescription: {
      type: String,
      maxlength: [160, "Meta description cannot exceed 160 characters"],
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
categorySchema.index({ slug: 1 });
categorySchema.index({ isActive: 1, order: 1 });
categorySchema.index({ name: "text", description: "text" });

// Auto-generate slug from name
categorySchema.pre("save", function (next) {
  if (!this.slug || this.isModified("name")) {
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
  next();
});

// Virtual for category URL
categorySchema.virtual("url").get(function () {
  return `/categories/${this.slug}`;
});

// Static methods
categorySchema.statics.findActive = function () {
  return this.find({ isActive: true }).sort({ order: 1, name: 1 });
};

categorySchema.statics.findWithPosts = function () {
  return this.find({ postCount: { $gt: 0 }, isActive: true });
};

categorySchema.statics.findPopular = function (limit = 10) {
  return this.find({ isActive: true }).sort({ postCount: -1 }).limit(limit);
};

// Instance methods
categorySchema.methods.incrementPostCount = function () {
  this.postCount += 1;
  return this.save();
};

categorySchema.methods.decrementPostCount = function () {
  if (this.postCount > 0) {
    this.postCount -= 1;
    return this.save();
  }
  return Promise.resolve(this);
};

export const Category = mongoose.model("Category", categorySchema);
