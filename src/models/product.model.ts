import {
  model,
  Schema,
  type InferSchemaType,
} from "mongoose";

const colorSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    value: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const variantSchema = new Schema(
  {
    color: {
      type: colorSchema,
      required: true,
    },

    imageUrl: {
      type: String,
      trim: true,
    },

    mainPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    discountPrice: {
      type: Number,
      default: null,
      min: 0,
    },

    quantity: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer",
      },
    },
  },
  { _id: false }
);

const productSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },

    mainPrice: {
      type: Number,
      min: 0,
    },

    discountPrice: {
      type: Number,
      default: null,
      min: 0,
    },

    quantity: {
      type: Number,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer",
      },
    },

    variants: {
      type: [variantSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export type ProductDocument =
  InferSchemaType<typeof productSchema>;

const ProductModel = model("Product", productSchema);

export default ProductModel;