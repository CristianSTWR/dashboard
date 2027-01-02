import {
    TrendingUp,
    TrendingDown,
    Minus
} from "lucide-react";

function IconoTendencia({ value }) {
    const Icon =
        value > 0
            ? TrendingUp
            : value < 0
                ? TrendingDown
                : Minus;

    return (
        <Icon
            aria-hidden="true"
            size={15}
            strokeWidth={2.5}
        />
    );
}

export default function TarjetaResumen({
    icon: Icon,
    tone,
    title,
    value,
    trend,
    comparison,
    invertedTrend = false
}) {
    const trendPositive = invertedTrend
        ? trend < 0
        : trend > 0;

    const trendClass =
        trend === 0
            ? "neutral"
            : trendPositive
                ? "positive"
                : "negative";

    return (
        <article className={`resumen-card resumen-card--${tone}`}>
            <div className="resumen-card-icon">
                <Icon aria-hidden="true" size={22} strokeWidth={2} />
            </div>

            <div className="resumen-card-content">
                <p className="resumen-card-label">{title}</p>

                <h2 className="resumen-card-value">{value}</h2>

                <div className={`resumen-card-comparacion is-${trendClass}`}>
                    <IconoTendencia value={trend} />
                    <span>{comparison}</span>
                </div>
            </div>
        </article>
    );
}