// import React from 'react'

// const Stockes = () => {
//   return (
//     <section className='h-full  bg-gray-500 col-span-10 '>
//                 result

//     </section>
//   )
// }

// export default Stockes

import React, { useState, useMemo, useContext } from 'react';
import {
  Search,
  Plus,
  Minus,
  ArrowUpDown,
  Package,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  RefreshCw,
  SlidersHorizontal,
  X,
  TrendingUp,
  Box
} from 'lucide-react';
import { useEffect } from 'react';
import { ProductAnalytics, reStock, stockAnalytics } from '../../../contex/Api';
import { ThemData } from '../../../contex/Theme';

// Initial Mock Product Data matching screenshot and supplementary store items
const INITIAL_PRODUCTS = [
  {
    id: '1',
    name: 'Stainless Steel Pour-Over Kettle',
    sku: 'KTL-STE-05',
    price: 65.00,
    stock: 0,
    image: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=100&auto=format&fit=crop&q=80'
  },
  {
    id: '2',
    name: 'Wireless Noise-Canceling Headphones',
    sku: 'AUD-ANC-03',
    price: 299.99,
    stock: 2,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100&auto=format&fit=crop&q=80'
  },
  {
    id: '3',
    name: 'Ergonomic Mesh Office Chair',
    sku: 'CHR-ERG-02',
    price: 349.00,
    stock: 8,
    image: 'https://images.unsplash.com/photo-1580481072645-022f9a6d1270?w=100&auto=format&fit=crop&q=80'
  },
  {
    id: '4',
    name: 'Matte Black Ceramic Mug Set',
    sku: 'MUG-BLK-06',
    price: 42.00,
    stock: 64,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=100&auto=format&fit=crop&q=80'
  },
  {
    id: '5',
    name: 'Mechanical Gaming Keyboard',
    sku: 'KBD-RGB-01',
    price: 129.50,
    stock: 4,
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=100&auto=format&fit=crop&q=80'
  },
  {
    id: '6',
    name: 'Ultra-Wide Curved Monitor 34"',
    sku: 'MON-34C-09',
    price: 699.00,
    stock: 116,
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=100&auto=format&fit=crop&q=80'
  }
];

const Stockes = () => {
  const { productStats } = useContext(ThemData)

  const [products, setProducts] = useState([]);
  const [totalSku, setTotalSku] = useState(0);
  const [totalUnits, setTotalUnits] = useState(0);
  const [filterProducts, setFilterProducts] = useState([])
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('LOWEST_STOCK');
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    stockAnalytic(searchQuery, sortBy, currentPage)
  }, [])
  async function stockAnalytic(search, sort, page) {
    try {
      const response = await stockAnalytics(search, sort, page)
      if (response.status === 200) {
        setProducts(response.data?.products)
        setTotalSku(response.data?.variant)
        setTotalUnits(response.data?.totalUnits)

        // setProducts(dbstock)
        // console.log(response.data?.data)
      }
    } catch (error) {
      console.log(error)
    }
  }
  console.log(products)
  // Custom Restock Modal State
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [customAmount, setCustomAmount] = useState(25);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getStockStatus = (stock) => {
    if (stock === 0) {
      return {
        label: 'Out of Stock',
        badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
        dotBg: 'bg-rose-500'
      };
    } else if (stock <= 5) {
      return {
        label: 'Low Stock',
        badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
        dotBg: 'bg-amber-500'
      };
    } else {
      return {
        label: 'Healthy',
        badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dotBg: 'bg-emerald-500'
      };
    }
  };

  // Quick Restock Handler (+25 Units or custom quantity)
  const handleRestock = (productSku, stock, amountToAdd = 25) => {
    setProducts(prevProducts =>
      prevProducts.map((product, id) => {
        if (product.sku === productSku) {
          const newStock = Math.max(product.stock, stock + amountToAdd);
          return { ...product, stock: newStock };
        }
        return product;
      })
    );
  };

  // Calculate Aggregates dynamically
  const metrics = useMemo(() => {
    const totalUnit = totalUnits;
    const lowStockCount = products.filter(p => p.stock > 0 && p.stock <= 5).length;
    const outOfStockCount = products.filter(p => p.stock === 0).length;

    return {
      totalUnit,
      lowStockCount,
      outOfStockCount
    };
  }, [products]);

  // Filtered and Sorted Products
  const processedProducts = useMemo(() => {
    return products
      .filter(product => {
        const matchesSearch =
          product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.sku.toLowerCase().includes(searchQuery.toLowerCase());

        if (!matchesSearch) return false;

        if (statusFilter === 'OUT_OF_STOCK') return product.stock === 0;
        if (statusFilter === 'LOW_STOCK') return product.stock > 0 && product.stock <= 5;
        if (statusFilter === 'HEALTHY') return product.stock > 5;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'LOWEST_STOCK') return a.stock - b.stock;
        if (sortBy === 'HIGHEST_STOCK') return b.stock - a.stock;
        if (sortBy === 'NAME') return a.name.localeCompare(b.name);
        if (sortBy === 'PRICE') return b.price - a.price;
        return 0;
      });
  }, [products, searchQuery, statusFilter, sortBy]);

  // setFilterProducts()

  // Open modal for fine-grained quantity modification
  const openRestockModal = (product) => {
    setSelectedProduct(product);
    setCustomAmount(25);
    setIsModalOpen(true);
  };

  // Reset to original state demo handler
  const handleResetDemo = () => {
    setProducts(products);
    setSearchQuery('');
    setStatusFilter('ALL');
    setSortBy('LOWEST_STOCK');
  };

  const handleStockUpdate = async (sku, stock, id) => {
    try {
      const payload = { sku: sku, stock: stock }
      const response = await reStock(payload, id)
      if (response.status === 200) {
        alert(response.data?.message)
        return
      }
      console.log(response.data)
    } catch (error) {
      console.log(error)
      alert(error?.response?.data?.message)
    }
  }

  return (
    <div className="h-full  col-span-10 min-h-screen bg-[#f8fafc] text-slate-800 p-4 sm:p-6 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">

        {/* HEADER SECTION */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Inventory & Stock Alerts
            </h1>
            <p className="text-slate-500 mt-1 text-sm sm:text-base font-normal">
              Monitor live stock counts, low inventory items, and stock replenishment.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleResetDemo}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-xs"
              title="Reset inventory counts to initial state"
            >
              <RefreshCw className="w-4 h-4" />
              Reset Demo Data
            </button>
          </div>
        </div>

        {/* STAT CARDS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">

          {/* Card 1: Total Inventory */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Total Inventory Items
              </span>
              <div className="p-2 bg-slate-50 rounded-xl text-slate-500">
                <Box className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                {totalUnits.toLocaleString()}
              </span>
              <span className="text-lg font-bold text-slate-900">units</span>
            </div>
            <p className="text-sm text-slate-500 mt-2">
              Across all active catalog variants
            </p>
          </div>

          {/* Card 2: Low Stock SKUs */}
          <div
            onClick={() => setStatusFilter(statusFilter === 'LOW_STOCK' ? 'ALL' : 'LOW_STOCK')}
            className={`bg-white rounded-2xl p-6 border shadow-xs hover:shadow-md transition-all cursor-pointer ${statusFilter === 'LOW_STOCK' ? 'ring-2 ring-amber-500 border-amber-200' : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Low Stock SKUs (≤5)
              </span>
              <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-amber-600">
                {metrics.lowStockCount}
              </span>
              <span className="text-lg font-bold text-amber-600">items</span>
            </div>
            <p className="text-sm font-medium text-amber-600 mt-2">
              Restock recommended soon
            </p>
          </div>

          {/* Card 3: Out of Stock SKUs */}
          <div
            onClick={() => setStatusFilter(statusFilter === 'OUT_OF_STOCK' ? 'ALL' : 'OUT_OF_STOCK')}
            className={`bg-white rounded-2xl p-6 border shadow-xs hover:shadow-md transition-all cursor-pointer ${statusFilter === 'OUT_OF_STOCK' ? 'ring-2 ring-rose-500 border-rose-200' : 'border-slate-100'
              }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Out of Stock SKUs
              </span>
              <div className="p-2 bg-rose-50 rounded-xl text-rose-600">
                <XCircle className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-extrabold text-rose-600">
                {metrics.outOfStockCount}
              </span>
              <span className="text-lg font-bold text-rose-600">items</span>
            </div>
            <p className="text-sm font-medium text-rose-600 mt-2">
              Action required
            </p>
          </div>

        </div>

        {/* STOCK STATUS DETAILS TABLE CONTAINER */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">

          {/* SECTION CONTROLS / FILTER BAR */}
          <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  Stock Status Details
                </h2>
                {statusFilter !== 'ALL' && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-500">Filtered by:</span>
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                      {statusFilter.replace('_', ' ')}
                      <button
                        onClick={() => setStatusFilter('ALL')}
                        className="hover:text-slate-900 ml-1"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  </div>
                )}
              </div>

              {/* Sorting and Search Toolbar */}
              <div className="flex flex-wrap items-center gap-3">

                {/* Search Bar */}
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search product or SKU..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Sort Dropdown */}
                <div className="relative inline-flex items-center">
                  <SlidersHorizontal className="w-3.5 h-3.5 absolute left-3 text-slate-400 pointer-events-none" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="pl-8 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900 transition-all appearance-none cursor-pointer"
                  >
                    <option value="LOWEST_STOCK">Sorted by lowest stock</option>
                    <option value="HIGHEST_STOCK">Sorted by highest stock</option>
                    <option value="NAME">Sorted by name</option>
                    <option value="PRICE">Sorted by price</option>
                  </select>
                  <ArrowUpDown className="w-3.5 h-3.5 absolute right-3 text-slate-400 pointer-events-none" />
                </div>

              </div>
            </div>
          </div>

          {/* TABLE SECTION */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-175">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Product</th>
                  <th className="py-3.5 px-6">SKU</th>
                  <th className="py-3.5 px-6">Price</th>
                  <th className="py-3.5 px-6">In Stock</th>
                  <th className="py-3.5 px-6">Stock Status</th>
                  <th className="py-3.5 px-6 text-right">Quick Restock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {processedProducts.length > 0 ? (
                  processedProducts.map((product, idx) => {
                    const status = getStockStatus(product.stock);

                    return (
                      <tr
                        key={idx}
                        className="hover:bg-slate-50/70 transition-colors group"
                      >
                        {/* Product Info */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3.5">
                            <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                              {product.image ? (
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.nextSibling.style.display = 'block';
                                  }}
                                />
                              ) : null}
                              <Package className="w-5 h-5 text-slate-400 hidden" />
                            </div>
                            <span className="font-semibold text-slate-900 group-hover:text-slate-900 transition-colors line-clamp-1">
                              {product.name}
                            </span>
                          </div>
                        </td>

                        {/* SKU */}
                        <td className="py-4 px-6 font-mono text-xs text-slate-400 font-medium">
                          {product.sku}
                        </td>

                        {/* Price */}
                        <td className="py-4 px-6 font-semibold text-slate-900">
                          ${product.price.toFixed(2)}
                        </td>

                        {/* In Stock */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <span className={`font-bold text-base ${product.stock === 0 ? 'text-rose-600' : 'text-slate-900'
                              }`}>
                              {product.stock}
                            </span>

                            {/* Inline adjustment controls */}
                            <div className="inline-flex items-center opacity-0 group-hover:opacity-100 transition-opacity gap-1 ml-2">
                              <button
                                onClick={() => handleRestock(product.sku, product.stock, -1)}
                                disabled={product.stock <= 0}
                                className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                                title="Decrease by 1"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => handleRestock(product.sku, product.stock, 1)}
                                className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100"
                                title="Increase by 1"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </td>

                        {/* Stock Status Badge */}
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${status.badgeBg}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${status.dotBg}`} />
                            {status.label}
                          </span>
                        </td>

                        {/* Quick Restock Action Button */}
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openRestockModal(product)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Custom restock count"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleStockUpdate(product.sku, product.stock, product.id)}
                              className="px-3.5 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 active:scale-95 rounded-lg transition-all shadow-xs inline-flex items-center gap-1"
                            >
                              {/* <Plus className="w-3 h-3 stroke-3" /> */}
                              Update
                            </button>

                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Box className="w-8 h-8 text-slate-300" />
                        <p className="font-medium text-slate-500">No inventory products found</p>
                        <p className="text-xs text-slate-400">Try adjusting your filter or search criteria</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER / SUMMARY */}

          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <div>
              Showing <span className="font-semibold text-slate-700">{processedProducts.length}</span> of <span className="font-semibold text-slate-700">{products.length}</span> catalog items
            </div>

            {/* Cleaned up pagination */}
            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage === 1}
                onClick={() =>{
                   setCurrentPage(prev => prev - 1)
                   stockAnalytic(searchQuery,sortBy,currentPage - 1)
                  }}
              >
                Previous
              </button>
              {Array.from({ length: Math.ceil(totalSku / 6) }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() =>{ 
                    setCurrentPage(page)
                    stockAnalytic(searchQuery,sortBy,page)}}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${currentPage === page
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                >
                  {page}
                </button>
              ))}
              <button
                disabled={currentPage === totalSku || totalSku === 0}
                onClick={() =>{
                   setCurrentPage(prev => prev + 1)
                   stockAnalytic(searchQuery,sortBy,currentPage + 1)
                  }}
              >
                Next
              </button>
            </div>

            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span> 0 Out of Stock
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span> 1-5 Low Stock
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> &gt;5 Healthy
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* CUSTOM RESTOCK MODAL */}
      {isModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-150">

            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Adjust Stock Level</h3>
                <p className="text-xs text-slate-500">{selectedProduct.name}</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl flex justify-between items-center border border-slate-100">
                <div>
                  <div className="text-xs font-medium text-slate-400">Current Stock</div>
                  <div className="text-xl font-bold text-slate-800">{selectedProduct.stock} units</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-400">SKU</div>
                  <div className="text-xs font-mono font-semibold text-slate-600">{selectedProduct.sku}</div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">
                  Add / Remove Units
                </label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setCustomAmount(prev => Math.max(1, prev - 5))}
                    className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:bg-slate-100"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(parseInt(e.target.value) || 0)}
                    className="w-full text-center py-2 text-lg font-bold border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:outline-none"
                  />
                  <button
                    onClick={() => setCustomAmount(prev => prev + 5)}
                    className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 active:bg-slate-100"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Preset quick buttons */}
              <div className="flex gap-2">
                {[10, 25, 50, 100].map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCustomAmount(amt)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-all ${customAmount === amt
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                  >
                    +{amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleRestock(selectedProduct.sku, selectedProduct.stock, customAmount);
                  setIsModalOpen(false);
                }}
                className="px-5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors"
              >
                Apply Restock
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default Stockes