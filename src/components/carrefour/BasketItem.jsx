export function BasketItem({ item, onRemove }) {
  const savings = (item.marketAvg - item.carrefourPrice).toFixed(2);

  return (
    <div className="flex items-center justify-between py-3.5 border-b border-gray-100 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 text-sm truncate">{item.name}</p>
        <p className="text-xs text-green-600 mt-0.5">חיסכון: ₪{savings}</p>
      </div>
      <div className="flex items-center gap-3 mr-3">
        <div className="text-right">
          <p className="font-bold text-blue-600 text-sm">₪{item.carrefourPrice.toFixed(2)}</p>
          <p className="text-xs text-gray-400 line-through">₪{item.marketAvg.toFixed(2)}</p>
        </div>
        <button
          onClick={() => onRemove(item.id)}
          className="w-7 h-7 flex items-center justify-center rounded-full bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-600 transition-colors text-lg leading-none"
          aria-label="הסר"
        >
          ×
        </button>
      </div>
    </div>
  );
}
