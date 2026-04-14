const TYPE_STYLES = {
  Hyper:     'bg-blue-50 text-blue-700 border-blue-200',
  Carrefour: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Market:    'bg-purple-50 text-purple-700 border-purple-200',
};

export function StoreCard({ store }) {
  const typeStyle = TYPE_STYLES[store.type] || TYPE_STYLES.Carrefour;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md hover:border-blue-100 transition-all">
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="font-bold text-gray-900 text-sm leading-snug flex-1">{store.name}</h3>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full border whitespace-nowrap ${typeStyle}`}>
          {store.type}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-sm text-gray-500 mb-1">
        <svg className="w-4 h-4 flex-shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span className="font-medium text-blue-600">{store.city}</span>
        <span>·</span>
        <span>{store.address}</span>
      </div>
    </div>
  );
}
