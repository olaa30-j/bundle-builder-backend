# Bundle Builder – Backend API

A RESTful backend service for the Bundle Builder application, built with Node.js, Express, TypeScript, and MongoDB.

The API manages product creation, product variants, pricing, inventory, and image uploads. Product images are stored in Cloudinary, while product information and image URLs are persisted in MongoDB.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express 5 | REST API framework |
| TypeScript | Static typing |
| MongoDB | Database |
| Mongoose | Data modeling and validation |
| Cloudinary | Image storage and hosting |
| Multer | Multipart file handling |

## Architecture

The backend follows a layered architecture to separate HTTP handling, business logic, database operations, and external services.

```text
src/
├── config/
│   ├── database.ts
│   └── cloudinary.ts
├── controllers/
│   └── product.controller.ts
├── middlewares/
│   ├── error.middleware.ts
│   └── upload.middleware.ts
├── models/
│   └── product.model.ts
├── routes/
│   └── product.routes.ts
├── services/
│   ├── cloudinary.service.ts
│   └── product.service.ts
├── utils/
│   └── app-error.ts
├── app.ts
└── server.ts
```

### Architectural Responsibilities

- **Routes:** Define API endpoints and attach middleware.
- **Controllers:** Handle HTTP requests and responses.
- **Services:** Implement business logic, input validation, and orchestration.
- **Models:** Define MongoDB schemas and data structures.
- **Middlewares:** Handle file uploads and centralized error responses.
- **Config:** Initialize database and Cloudinary connections.
- **Utils:** Provide reusable application utilities and custom errors.

This separation keeps controllers focused on HTTP concerns and makes business logic easier to maintain and test.

## Product Data Model

The API supports two product configurations:

### 1. Products Without Variants

Pricing and inventory are stored directly on the product.

```json
{
  "name": "Wyze Duo Cam Doorbell",
  "description": "Two cameras. Two views. Double the porch protection.",
  "imageUrl": "https://res.cloudinary.com/...",
  "mainPrice": 69.98,
  "discountPrice": 59.98,
  "quantity": 4,
  "variants": []
}
```

### 2. Products With Variants

Each variant has its own color, pricing, discount, and available stock.

```json
{
  "name": "Wyze Cam Floodlight v2",
  "description": "2K floodlight camera with a 160° wide-angle view.",
  "imageUrl": "https://res.cloudinary.com/...",
  "variants": [
    {
      "color": {
        "name": "White",
        "value": "#FFFFFF"
      },
      "imageUrl": "https://res.cloudinary.com/...",
      "mainPrice": 89.98,
      "discountPrice": 69.98,
      "quantity": 30
    },
    {
      "color": {
        "name": "Black",
        "value": "#000000"
      },
      "imageUrl": "https://res.cloudinary.com/...",
      "mainPrice": 89.98,
      "discountPrice": 69.98,
      "quantity": 3
    }
  ]
}
```

**Data rules:**

- Products without variants use product-level pricing and inventory.
- Products with variants use variant-level pricing and inventory.
- Product-level pricing and quantity are not accepted when variants exist.
- Discount prices must be lower than their corresponding main prices.
- Quantity represents available inventory and must be a non-negative integer.
- A maximum of 9 variants is supported.

## Image Upload Strategy

Multer handles incoming multipart form-data using memory storage. Images are uploaded to Cloudinary, and only their secure URLs are stored in MongoDB.

### Image Handling Rules

- Products without variants require an `image` field.
- Products with variants require the first variant image (`variantImages.0`).
- The first variant image is also used as the main product image.
- Additional variant images are optional.
- If an additional variant has no image, its `imageUrl` is omitted.
- The same uploaded first-variant image URL is reused for the product and first variant, avoiding duplicate uploads.

### Upload Flow

1. Receive multipart form-data.
2. Validate product fields and variant data.
3. Validate uploaded image fields and variant indexes.
4. Upload the main image to Cloudinary.
5. Upload additional variant images when provided.
6. Save product information and Cloudinary URLs in MongoDB.
7. If product creation fails after image uploads, attempt to delete the uploaded Cloudinary images to avoid orphaned files.

## API Documentation

Base URL:

```text
http://localhost:5000/api
```

| Method | Endpoint | Description |
|---|---|---|
| GET | `/products` | Retrieve all products |
| POST | `/products` | Create a product |

## Validation and Error Handling

The API validates incoming product data before saving it.

Current validation rules include:

- Product name and description are required.
- Image files must have an image MIME type.
- Maximum image size: 5 MB per file.
- Maximum uploaded files: 10 per request.
- Maximum variants: 9.
- Variant color name and value are required.
- Prices must be valid, non-negative numbers.
- Discount price must be lower than main price.
- Quantity must be a non-negative integer.
- Product image requirements depend on whether variants exist.

A centralized error-handling middleware handles application errors, Multer errors, and Mongoose validation errors.

**Example error response:**

```json
{
  "success": false,
  "message": "Product name and description are required"
}
```

| Status Code | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Product created |
| 400 | Validation or request error |
| 404 | Route not found |
| 500 | Internal server error |

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB database (local or MongoDB Atlas)
- Cloudinary account

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file in the backend root directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

CLIENT_URL=http://localhost:5173
```

### 3. Run the development server

```bash
npm run dev
```

The API will be available at:

```text
http://localhost:5000
```

### 4. Build the project

```bash
npm run build
```

### 5. Run the production build

```bash
npm start
```

### 6. Type-check the project

```bash
npm run type-check
```

## Testing

API endpoints can be tested using Thunder Client or Postman.

For image upload requests, use `multipart/form-data` and select the appropriate file fields.

## Current Scope

Implemented:

- Product creation.
- Product creation with multiple variants.
- Product-level and variant-level pricing and inventory.
- Cloudinary image uploads.
- Product image reuse from the first variant.
- Product listing.
- Input validation and centralized error handling.

Potential future improvements:

- Retrieve a product by ID.
- Update and delete products.
- Pagination and filtering.
- Product search.
- Automated unit and integration tests.
- Stronger image content validation.

---

**Bundle Builder – Backend API**