const StatsCard = ({ label, value, sub, subColor = "text-green-400" }) => (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <p className="text-xs text-gray-400 mb-1">{label}</p>
        <p className="text-2xl font-semibold text-white">{value}</p>
        {sub && <p className={`text-xs mt-1 ${subColor}`}>{sub}</p>}
    </div>
);

export default StatsCard;
