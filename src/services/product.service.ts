import ProductModel from "../models/product.model.js";
import AppError from "../utils/app-error.js";

import {
    uploadImage,
    deleteImage,
    type UploadedImage,
} from "./cloudinary.service.js";

type ProductVariantInput = {
    color: {
        name: string;
        value: string;
    };
    mainPrice: number;
    discountPrice: number | null;
    quantity: number;
};

type CreateProductInput = {
    name: string;
    description: string;
    mainPrice?: number;
    discountPrice?: number | null;
    quantity?: number;
    variants: ProductVariantInput[];
};

type RawVariantInput = {
    color?: {
        name?: unknown;
        value?: unknown;
    };
    mainPrice?: unknown;
    discountPrice?: unknown;
    quantity?: unknown;
};

const parsePrice = (
    value: unknown,
    fieldName: string
): number | null => {
    if (value === undefined || value === null || value === "") {
        return null;
    }

    const parsed = Number(value);

    if (!Number.isFinite(parsed) || parsed < 0) {
        throw new AppError(
            `${fieldName} must be a valid non-negative number`
        );
    }

    return parsed;
};

const parseQuantity = (
    value: unknown,
    fieldName: string
): number => {
    if (
        value === undefined ||
        value === null ||
        (typeof value === "string" && value.trim() === "")
    ) {
        throw new AppError(
            `${fieldName} must be a non-negative integer`
        );
    }

    const parsed = Number(value);

    if (!Number.isInteger(parsed) || parsed < 0) {
        throw new AppError(
            `${fieldName} must be a non-negative integer`
        );
    }

    return parsed;
};

const validateDiscount = (
    mainPrice: number,
    discountPrice: number | null,
    fieldName: string
): void => {
    if (
        discountPrice !== null &&
        discountPrice >= mainPrice
    ) {
        throw new AppError(
            `${fieldName} must be less than the main price`
        );
    }
};

const parseVariants = (value: unknown): ProductVariantInput[] => {
    if (value === undefined || value === "") {
        return [];
    }

    let parsed: unknown;

    try {
        parsed =
            typeof value === "string"
                ? JSON.parse(value)
                : value;
    } catch {
        throw new AppError(
            "Variants must be a valid JSON array"
        );
    }

    if (!Array.isArray(parsed)) {
        throw new AppError(
            "Variants must be a valid JSON array"
        );
    }

    if (parsed.length > 9) {
        throw new AppError(
            "Maximum number of variants is 9"
        );
    }

    return parsed.map((item: unknown, index: number) => {
        if (
            typeof item !== "object" ||
            item === null ||
            Array.isArray(item)
        ) {
            throw new AppError(`Variant ${index} must be an object`);
        }

        const variant = item as RawVariantInput;
        const color = variant.color;

        if (
            !color ||
            typeof color.name !== "string" ||
            typeof color.value !== "string" ||
            !color.name.trim() ||
            !color.value.trim()
        ) {
            throw new AppError(
                `Variant ${index} must have a valid color`
            );
        }

        const mainPrice = parsePrice(
            variant.mainPrice,
            `Variant ${index} main price`
        );

        if (mainPrice === null) {
            throw new AppError(
                `Variant ${index} main price is required`
            );
        }

        const discountPrice = parsePrice(
            variant.discountPrice,
            `Variant ${index} discount price`
        );

        const quantity = parseQuantity(
            variant.quantity,
            `Variant ${index} quantity`
        );

        validateDiscount(
            mainPrice,
            discountPrice,
            `Variant ${index} discount price`
        );

        return {
            color: {
                name: color.name.trim(),
                value: color.value.trim(),
            },
            mainPrice,
            discountPrice,
            quantity,
        };
    });
};

const parseProductInput = (
    body: Record<string, unknown>
): CreateProductInput => {
    const name =
        typeof body.name === "string" ? body.name.trim() : "";

    const description =
        typeof body.description === "string"
            ? body.description.trim()
            : "";

    if (!name || !description) {
        throw new AppError(
            "Product name and description are required"
        );
    }

    const variants = parseVariants(body.variants);

    const mainPrice = parsePrice(
        body.mainPrice,
        "Main price"
    );

    const discountPrice = parsePrice(
        body.discountPrice,
        "Discount price"
    );

    let quantity: number | undefined;

    if (variants.length === 0) {
        if (mainPrice === null) {
            throw new AppError(
                "Main price is required when product has no variants"
            );
        }

        quantity = parseQuantity(
            body.quantity,
            "Product quantity"
        );

        validateDiscount(
            mainPrice,
            discountPrice,
            "Discount price"
        );
    } else {
        if (
            mainPrice !== null ||
            discountPrice !== null ||
            body.quantity !== undefined
        ) {
            throw new AppError(
                "Product-level price and quantity fields are not allowed when variants exist"
            );
        }
    }

    return {
        name,
        description,
        ...(mainPrice !== null ? { mainPrice } : {}),
        ...(discountPrice !== null ? { discountPrice } : {}),
        ...(quantity !== undefined ? { quantity } : {}),
        variants,
    };
};

const calculateDiscountPercent = (
    mainPrice: number,
    discountPrice: number | null
): number | null => {
    if (
        discountPrice === null ||
        discountPrice >= mainPrice ||
        mainPrice <= 0
    ) {
        return null;
    }

    return Math.round(
        ((mainPrice - discountPrice) / mainPrice) * 100
    );
};

// ///////////////////////// Create New Product ///////////////////////////// //
export const createProduct = async (
    body: Record<string, unknown>,
    files: Express.Multer.File[]
) => {
    const input = parseProductInput(body);

    const productImages = files.filter(
        (file) => file.fieldname === "image"
    );

    const variantImageMap = new Map<
        number,
        Express.Multer.File
    >();

    for (const file of files) {
        if (file.fieldname === "image") {
            continue;
        }

        const match = file.fieldname.match(
            /^variantImages\.(\d+)$/
        );

        if (!match) {
            throw new AppError(
                `Unexpected image field: ${file.fieldname}`
            );
        }

        const index = Number(match[1]);

        if (
            !Number.isSafeInteger(index) ||
            index < 0 ||
            index >= input.variants.length ||
            variantImageMap.has(index)
        ) {
            throw new AppError(
                `Invalid or duplicate variant image index: ${index}`
            );
        }

        variantImageMap.set(index, file);
    }

    let productImageFile: Express.Multer.File;

    if (input.variants.length > 0) {
        if (productImages.length > 0) {
            throw new AppError(
                "Use variantImages.0 as the main product image when variants exist"
            );
        }

        const firstVariantImage = variantImageMap.get(0);

        if (!firstVariantImage) {
            throw new AppError(
                "The first variant image (variantImages.0) is required"
            );
        }

        productImageFile = firstVariantImage;
    } else {
        if (productImages.length !== 1) {
            throw new AppError(
                "Exactly one product image is required"
            );
        }

        productImageFile = productImages[0]!;
    }

    const uploadedImages: UploadedImage[] = [];

    try {
        const uploadedProductImage = await uploadImage(
            productImageFile
        );

        uploadedImages.push(uploadedProductImage);

        const variants = [];

        for (const [index, variant] of input.variants.entries()) {
            let imageUrl: string | undefined;

            if (index === 0) {
                // Reuse the main product image for the first variant.
                imageUrl = uploadedProductImage.imageUrl;
            } else {
                const variantFile = variantImageMap.get(index);

                if (variantFile) {
                    const uploadedVariantImage = await uploadImage(
                        variantFile
                    );

                    uploadedImages.push(uploadedVariantImage);
                    imageUrl = uploadedVariantImage.imageUrl;
                }
            }

            variants.push({
                color: variant.color,
                mainPrice: variant.mainPrice,
                discountPrice: variant.discountPrice,
                quantity: variant.quantity,
                ...(imageUrl ? { imageUrl } : {}),
            });
        }

        const product = await ProductModel.create({
            name: input.name,
            description: input.description,
            imageUrl: uploadedProductImage.imageUrl,

            ...(input.mainPrice !== undefined
                ? { mainPrice: input.mainPrice }
                : {}),

            ...(input.discountPrice !== undefined
                ? { discountPrice: input.discountPrice }
                : {}),

            ...(input.quantity !== undefined
                ? { quantity: input.quantity }
                : {}),

            variants,
        });

        return product;
    } catch (error) {
        await Promise.allSettled(
            uploadedImages.map((image) =>
                deleteImage(image.publicId)
            )
        );

        throw error;
    }
};

// ///////////////////////// Get All Products ///////////////////////////// //
// Products sorted by createdAt in descending order (newest first)
export const getProducts = async () => {
    const products = await ProductModel.find()
        .sort({ createdAt: -1 })
        .lean();

    return products.map((product) => {
        if (product.variants.length > 0) {
            return {
                ...product,
                variants: product.variants.map((variant) => ({
                    ...variant,
                    ...(variant.discountPrice != null && {
                        discountPercent: calculateDiscountPercent(
                            variant.mainPrice,
                            variant.discountPrice
                        ),
                    }),
                })),
            };
        }

        return {
            ...product,
            ...(product.discountPrice != null && {
                discountPercent: calculateDiscountPercent(
                    product.mainPrice ?? 0,
                    product.discountPrice
                ),
            }),
        };
    });
};