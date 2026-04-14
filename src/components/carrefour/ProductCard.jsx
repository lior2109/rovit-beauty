export function ProductCard({ product, onAddToBasket, inBasket }) {
  const savingsPct = ((product.marketAvg - product.carrefourPrice) / product.marketAvg * 100).toFixed(0);
  const savingsAmt = (product.marketAvg - product.carrefourPrice).toFixed(2);

  return (
    <div className="relative bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md hover:border-blue-100 transition-all">
      {product.badge === 'best-deal' && (
        <span className="absolute top-3 left-3 bg-green-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
          עסקה הכי טובה
        </span>
      )}

      <div className="mb-4 pt-1">
        <h3 className="font-bold text-gray-900 text-base">{product.name}</h3>
        <p className="text-xs text-gray-400 mt-0.5">{product.nameEn}</p>
      </div>

      <div className="flex items-end justify-between mb-4">
        <div>
          <p className="text-xs text-gray-400 mb-0.5">קארפור</p>
          <p className="text-2xl font-black text-blue-600">₪{product.carrefourPrice.toFixed(2)}</p>
        </div>
        <div className="text-left">
          <p className="text-xs text-gray-400 mb-0.5">ממוצע שוק</p>
          <p className="text-base font-medium text-gray-400 line-through">₪{product.marketAvg.toFixed(2)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="bg-green-50 border border-green-100 rounded-xl px-3 py-1.5 text-center">
          <p className="text-xs text-green-600">חיסכון</p>
          <p className="text-base font-black text-green-600">{savingsPct}% · ₪{savingsAmt}</p>
        </div>
      </div>

      <button
        onClick={() => onAddToBasket(product)}
        disabled={inBasket}
        className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all ${
          inBasket
            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
            : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'
        }`}
      >
        {inBasket ? '✓ נמצא בסל' : '+ הוסף לסל'}
      </button>
    </div>
  );
}
