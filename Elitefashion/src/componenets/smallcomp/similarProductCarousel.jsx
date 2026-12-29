
export default function SimilarCategoryProducts({
    categoryName = "Similar",
    currentProduct,
    products = [],
    onSelectProduct,
}) {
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