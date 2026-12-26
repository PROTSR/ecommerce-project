// import React, { useState } from "react";

// const DEFAULT_PRODUCTS = [
//     {
//         id: "p1",
//         name: "Classic Straight Leg Indigo Jeans",
//         color: "Indigo",
//         price: 54.99,
//         sizes: ["S", "M", "L"],
//         image: "/images/denim-straight.jpg",
//     },
//     {
//         id: "p2",
//         name: "Charcoal Slim Stretch Denim",
//         color: "Charcoal",
//         price: 52.0,
//         sizes: ["S", "M", "L"],
//         image: "/images/denim-black.jpg",
//     },
//     {
//         id: "p3",
//         name: "Tailored Slim Chino Trousers",
//         color: "Sand",
//         price: 44.99,
//         sizes: ["S", "M", "L"],
//         image: "/images/denim-chino.jpg",
//     },
//     {
//         id: "p4",
//         name: "Vintage Wash Denim Jacket",
//         color: "Blue",
//         price: 79.99,
//         sizes: ["S", "M", "L"],
//         image: "/images/denim-jacket.jpg",
//     },
// ];

// export default function SimilarCategoryProducts({
//     categoryName = "Denim & Jeans",
//     products = DEFAULT_PRODUCTS,
//     onAddToCart,
//     onProductClick,
//     onViewAll,
// }) {
//     const [selectedSizes, setSelectedSizes] = useState(() =>
//         Object.fromEntries(products.map((p) => [p.id, p.sizes?.[0] || "S"]))
//     );
//     const [addedIds, setAddedIds] = useState({});

//     const handleSizeSelect = (productId, size) => {
//         setSelectedSizes((prev) => ({ ...prev, [productId]: size }));
//     };

//     const handleAddClick = (product) => {
//         const chosenSize = selectedSizes[product.id];
//         onAddToCart?.({ ...product, selectedSize: chosenSize, quantity: 1 });

//         setAddedIds((prev) => ({ ...prev, [product.id]: true }));
//         setTimeout(() => {
//             setAddedIds((prev) => ({ ...prev, [product.id]: false }));
//         }, 1400);
//     };

//     return (
//         <section className="w-full max-w-[1160px] mx-auto mt-8 border border-slate-300 bg-white p-6 md:p-8">
//             {/* Section Header */}
//             <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6 pb-4 border-b border-slate-200">
//                 <div>
//                     <span className="text-xs font-semibold uppercase tracking-wider text-[#7c00d4]">
//                         More in {categoryName}
//                     </span>
//                     <h2 className="text-2xl font-bold text-slate-900 mt-0.5">
//                         Similar Category Products
//                     </h2>
//                 </div>

//                 <button
//                     type="button"
//                     onClick={onViewAll}
//                     className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-[#7c00d4] transition-colors"
//                 >
//                     View all in {categoryName}
//                     <span aria-hidden="true">→</span>
//                 </button>
//             </div>

//             {/* Product Grid */}
//             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
//                 {products.map((product) => {
//                     const activeSize = selectedSizes[product.id];
//                     const isAdded = !!addedIds[product.id];

//                     return (
//                         <article
//                             key={product.id}
//                             className="group flex flex-col border border-slate-200 bg-[#fdf9e6] transition-shadow hover:shadow-md"
//                         >
//                             {/* Product Image */}
//                             <button
//                                 type="button"
//                                 onClick={() => onProductClick?.(product)}
//                                 className="relative aspect-square w-full overflow-hidden bg-[#f7f4eb] border-b border-slate-200 text-left"
//                             >
//                                 <img
//                                     src={product.image}
//                                     alt={product.name}
//                                     className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
//                                 />
//                                 {product.color && (
//                                     <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 text-[11px] font-semibold bg-[#7c00d4] text-white">
//                                         {product.color}
//                                     </span>
//                                 )}
//                             </button>

//                             {/* Product Details */}
//                             <div className="flex flex-col flex-1 p-4">
//                                 <h3
//                                     onClick={() => onProductClick?.(product)}
//                                     className="text-base font-bold text-slate-900 leading-snug line-clamp-2 min-h-[2.75rem] cursor-pointer hover:text-[#7c00d4]"
//                                 >
//                                     {product.name}
//                                 </h3>

//                                 {/* Size Selector */}
//                                 {product.sizes?.length > 0 && (
//                                     <div className="mt-3">
//                                         <span className="block text-xs font-bold text-slate-800 mb-1.5">
//                                             Sizes :
//                                         </span>
//                                         <div className="flex items-center gap-1.5">
//                                             {product.sizes.map((size) => {
//                                                 const active = size === activeSize;
//                                                 return (
//                                                     <button
//                                                         key={size}
//                                                         type="button"
//                                                         onClick={() => handleSizeSelect(product.id, size)}
//                                                         className={`w-7 h-7 text-xs font-bold border transition-colors ${active
//                                                                 ? "bg-[#7c00d4] text-white border-[#7c00d4]"
//                                                                 : "bg-white text-slate-800 border-slate-300 hover:border-[#7c00d4]"
//                                                             }`}
//                                                     >
//                                                         {size}
//                                                     </button>
//                                                 );
//                                             })}
//                                         </div>
//                                     </div>
//                                 )}

//                                 {/* Price */}
//                                 <div className="mt-3.5 text-lg font-extrabold text-[#7c00d4]">
//                                     ${Number(product.price).toFixed(2)}
//                                 </div>

//                                 {/* Add to Cart */}
//                                 <button
//                                     type="button"
//                                     onClick={() => handleAddClick(product)}
//                                     className={`mt-3 w-full py-2.5 px-4 rounded-full text-xs font-bold text-white transition-colors ${isAdded
//                                             ? "bg-[#7c00d4]"
//                                             : "bg-[#0f172a] hover:bg-slate-800"
//                                         }`}
//                                 >
//                                     {isAdded ? "Added to Cart ✓" : "Add to Cart"}
//                                 </button>
//                             </div>
//                         </article>
//                     );
//                 })}
//             </div>
//         </section>
//     );
// }


// // ## Usage Below Your Product Detail Card

// // import SimilarCategoryProducts from "./SimilarCategoryProducts";

// // Inside your ProductDetailPage component:
// {/* <main> */ }
// {/* Your existing product detail card */ }
// {/* <ProductDetailCard product={currentProduct} /> */ }

// {/* Similar category products section */ }
// {/* <SimilarCategoryProducts
//     categoryName="Denim & Jeans"
//     products={similarProducts}
//     onAddToCart={(item) => addToCart(item)}
//     onProductClick={(product) => navigate(`/product/${product.id}`)}
//     // onViewAll={() => navigate(`/category/${currentProduct.category}`)}
//   />
// </main> */}


// import React, { useState } from "react";

// const DEFAULT_PRODUCTS = [
//     {
//         id: "p1",
//         name: "Classic Straight Leg Indigo Jeans",
//         color: "Indigo",
//         price: 54.99,
//         sizes: ["S", "M", "L"],
//         image: "/images/denim-straight.jpg",
//     },
//     {
//         id: "p2",
//         name: "Charcoal Slim Stretch Denim",
//         color: "Charcoal",
//         price: 52.0,
//         sizes: ["S", "M", "L"],
//         image: "/images/denim-black.jpg",
//     },
//     {
//         id: "p3",
//         name: "Tailored Slim Chino Trousers",
//         color: "Sand",
//         price: 44.99,
//         sizes: ["S", "M", "L"],
//         image: "/images/denim-chino.jpg",
//     },
//     {
//         id: "p4",
//         name: "Vintage Wash Denim Jacket",
//         color: "Blue",
//         price: 79.99,
//         sizes: ["S", "M", "L"],
//         image: "/images/denim-jacket.jpg",
//     },
// ];

// export default function SimilarCategoryProducts({
//     categoryName = "Denim & Jeans",
//     products = DEFAULT_PRODUCTS,
//     onAddToCart,
//     onProductClick,
//     onViewAll,
// }) {
//     const [selectedSizes, setSelectedSizes] = useState(() =>
//         Object.fromEntries(products.map((p) => [p.id, p.sizes?.[0] || "S"]))
//     );
//     const [addedIds, setAddedIds] = useState({});

//     const handleSizeSelect = (productId, size) => {
//         setSelectedSizes((prev) => ({ ...prev, [productId]: size }));
//     };

//     const handleAddClick = (product) => {
//         const chosenSize = selectedSizes[product.id];
//         onAddToCart?.({ ...product, selectedSize: chosenSize, quantity: 1 });

//         setAddedIds((prev) => ({ ...prev, [product.id]: true }));
//         setTimeout(() => {
//             setAddedIds((prev) => ({ ...prev, [product.id]: false }));
//         }, 1400);
//     };

//     return (
//         <section className="max-w-6xl mx-auto pt-6 mt-6 border-t border-zinc-200 flex flex-col gap-5 font-sans text-zinc-950">
//             {/* Section Header */}
//             <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
//                 <div>
//                     <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
//                         More in {categoryName}
//                     </span>
//                     <h2 className="text-2xl font-serif tracking-tight text-zinc-950 mt-0.5">
//                         Similar Category Products
//                     </h2>
//                 </div>

//                 {onViewAll && (
//                     <button
//                         type="button"
//                         onClick={onViewAll}
//                         className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-950 hover:text-purple-700 transition-colors self-start sm:self-auto"
//                     >
//                         View all in {categoryName}
//                         <span aria-hidden="true">→</span>
//                     </button>
//                 )}
//             </div>

//             {/* Product Grid */}
//             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
//                 {products.map((product) => {
//                     const activeSize = selectedSizes[product.id];
//                     const isAdded = !!addedIds[product.id];

//                     return (
//                         <article
//                             key={product.id}
//                             className="group flex flex-col rounded-lg border border-zinc-200 bg-white overflow-hidden hover:border-zinc-400 transition-colors"
//                         >
//                             {/* Product Image */}
//                             <button
//                                 type="button"
//                                 onClick={() => onProductClick?.(product)}
//                                 className="relative bg-zinc-100 p-4 border-b border-zinc-200 text-left"
//                             >
//                                 <div className="w-full rounded-md overflow-hidden border border-zinc-200 bg-white">
//                                     <img
//                                         src={product.image}
//                                         alt={product.name}
//                                         className="w-full aspect-[3/4] object-cover block transition-transform duration-300 group-hover:scale-105"
//                                     />
//                                 </div>
//                                 {product.color && (
//                                     <span className="absolute top-6 left-6 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-white/95 border border-zinc-200 text-zinc-950">
//                                         {product.color}
//                                     </span>
//                                 )}
//                             </button>

//                             {/* Product Details */}
//                             <div className="flex flex-col flex-1 p-5 justify-between gap-5">
//                                 <div className="flex flex-col gap-4">
//                                     <div className="flex flex-col gap-1 pb-3 border-b border-zinc-200">
//                                         <h3
//                                             onClick={() => onProductClick?.(product)}
//                                             className="text-lg font-serif tracking-tight text-zinc-950 leading-snug line-clamp-2 min-h-[2.75rem] cursor-pointer hover:text-purple-700 transition-colors"
//                                         >
//                                             {product.name}
//                                         </h3>
//                                         <div className="text-base font-semibold font-mono text-purple-700 tabular-nums">
//                                             ${Number(product.price).toFixed(2)}
//                                         </div>
//                                     </div>

//                                     {/* Size Selector */}
//                                     {product.sizes?.length > 0 && (
//                                         <div className="flex flex-col gap-1.5">
//                                             <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
//                                                 Sizes :
//                                             </span>
//                                             <div className="flex flex-wrap items-center gap-1.5">
//                                                 {product.sizes.map((size) => {
//                                                     const active = size === activeSize;
//                                                     return (
//                                                         <button
//                                                             key={size}
//                                                             type="button"
//                                                             onClick={() => handleSizeSelect(product.id, size)}
//                                                             className={`inline-flex items-center justify-center min-w-[36px] h-8 px-2.5 rounded-md border text-xs font-semibold transition-colors ${active
//                                                                     ? "border-purple-700 bg-purple-700 text-white"
//                                                                     : "border-zinc-200 bg-white text-zinc-950 hover:border-zinc-400 hover:bg-zinc-100"
//                                                                 }`}
//                                                         >
//                                                             {size}
//                                                         </button>
//                                                     );
//                                                 })}
//                                             </div>
//                                         </div>
//                                     )}
//                                 </div>

//                                 {/* Add to Cart */}
//                                 <button
//                                     type="button"
//                                     onClick={() => handleAddClick(product)}
//                                     className={`w-full inline-flex items-center justify-center px-4 py-2.5 rounded-md text-xs font-semibold transition-colors ${isAdded
//                                             ? "bg-purple-700 text-white"
//                                             : "bg-zinc-900 text-white hover:bg-purple-700 active:bg-purple-800"
//                                         }`}
//                                 >
//                                     {isAdded ? "Added to Cart ✓" : "Add to Cart"}
//                                 </button>
//                             </div>
//                         </article>
//                     );
//                 })}
//             </div>
//         </section>
//     );
// }


// ## Usage Below Your Product Detail Card

// jsx
// <SimilarCategoryProducts
//   categoryName="Denim & Jeans"
//   products={similarProducts}
//   onAddToCart={(item) => addToCart(item)}
//   onProductClick={(product) => navigate(`/product/${product.id}`)}
//   onViewAll={() => navigate(`/category/${currentProduct.category}`)}
// />

import React from "react";

export default function SimilarCategoryProducts({
    categoryName = "Similar",
    currentProduct,
    products = [],
    onSelectProduct,
}) {
    // Optional: hide the product that's already displayed at the top
    const filteredProducts = currentProduct
        ? products.filter(
            (p) => (p._id || p.id) !== (currentProduct._id || currentProduct.id)
        )
        : products;

    if (filteredProducts.length === 0) return null;

    return (
        <section className="max-w-6xl mx-auto w-full pt-6 mt-6 border-t border-zinc-200 flex flex-col gap-5 font-sans text-zinc-950">
            {/* Section Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
                        More in {currentProduct?.category || categoryName}
                    </span>
                    <h2 className="text-2xl font-serif tracking-tight text-zinc-950 mt-0.5">
                        Similar Category Products
                    </h2>
                </div>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredProducts.map((product) => {
                    const productId = product._id || product.id;
                    const productImage = product.images?.[0] || product.image;
                    const productPrice = product.size?.[0]?.price ?? product.price;
                    const productColor =
                        product.size?.[0]?.color?.[0]?.color || product.color;
                    const availableSizes =
                        product.size?.map((s) => s.size) || product.sizes || [];

                    return (
                        <article
                            key={productId}
                            onClick={() => onSelectProduct?.(product)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    onSelectProduct?.(product);
                                }
                            }}
                            className="group cursor-pointer flex flex-col rounded-lg border border-zinc-200 bg-white overflow-hidden hover:border-purple-700 hover:shadow-md transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700"
                        >
                            {/* Product Image */}
                            <div className="relative bg-zinc-100 p-4 border-b border-zinc-200">
                                <div className="w-full rounded-md overflow-hidden border border-zinc-200 bg-white">
                                    <img
                                        src={productImage}
                                        alt={product.name}
                                        className="w-full aspect-[3/4] object-cover block transition-transform duration-300 group-hover:scale-105"
                                    />
                                </div>
                                {productColor && (
                                    <span className="absolute top-6 left-6 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-white/95 border border-zinc-200 text-zinc-950">
                                        {productColor}
                                    </span>
                                )}
                            </div>

                            {/* Product Details */}
                            <div className="flex flex-col flex-1 p-5 gap-3">
                                <div className="flex flex-col gap-1 pb-3 border-b border-zinc-200">
                                    <h3 className="text-lg font-serif tracking-tight text-zinc-950 leading-snug line-clamp-2 min-h-[2.75rem] group-hover:text-purple-700 transition-colors">
                                        {product.name}
                                    </h3>
                                    {productPrice !== undefined && (
                                        <div className="text-base font-semibold font-mono text-purple-700 tabular-nums">
                                            {Number(productPrice).toFixed(2)}/-
                                        </div>
                                    )}
                                </div>

                                {/* Available Sizes (display only) */}
                                {availableSizes.length > 0 && (
                                    <div className="flex flex-col gap-1.5">
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
                                            Available Sizes :
                                        </span>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {availableSizes.map((size) => (
                                                <span
                                                    key={size}
                                                    className="inline-flex items-center justify-center min-w-[32px] h-7 px-2 rounded-md border border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-700"
                                                >
                                                    {size}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}