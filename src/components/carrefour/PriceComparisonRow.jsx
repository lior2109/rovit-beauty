export function PriceComparisonRow({ product }) {
  const savingsPct = ((product.marketAvg - product.carrefourPrice) / product.marketAvg * 100).toFixed(0);

  return (
    <tr className="border-b border-gray-100 hover:bg-blue-50/30 transition-colors">
      <td className="py-4 px-4 text-right">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900 text-sm">{product.name}</span>
          {product.badge === 'best-deal' && (
            <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded-full border border-green-200">
              הכי טוב
            </span>
          )}
        </div>
        <span className="text-xs text-gray-400">{product.nameEn}</span>
      </td>
      <td className="py-4 px-4 text-right">
        <span className="font-black text-blue-600">₪{product.carrefourPrice.toFixed(2)}</span>
      </td>
      <td className="py-4 px-4 text-right">
        <span className="text-gray-400 line-through text-sm">₪{product.marketAvg.toFixed(2)}</span>
      </td>
      <td className="py-4 px-4 text-right">
        <span className="bg-green-50 text-green-700 font-bold text-sm px-3 py-1 rounded-full border border-green-200">
          {savingsPct}%
        </span>
      </td>
    </tr>
  );
}
