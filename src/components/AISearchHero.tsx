import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Search, ArrowRight, Mic, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

interface AISearchHeroProps {
    onSearch?: (query: string) => void;
    className?: string;
}

const placeholderExamples = [
    "SUV econômico até R$ 80 mil para família",
    "Primeiro carro confiável até R$ 50 mil",
    "Sedan executivo com baixa quilometragem",
    "Carro automático econômico para cidade",
    "Caminhonete 4x4 para trabalho",
    "Hatch compacto até R$ 40 mil",
];

const popularSearches = [
    { label: "SUV familiar até R$80k", icon: "🚗" },
    { label: "Econômico para cidade", icon: "⛽" },
    { label: "Primeiro carro confiável", icon: "✅" },
    { label: "Caminhonete 4x4", icon: "🛻" },
];

export function AISearchHero({ onSearch, className }: AISearchHeroProps) {
    const navigate = useNavigate();
    const [query, setQuery] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [placeholderIndex, setPlaceholderIndex] = useState(0);
    const [isFocused, setIsFocused] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    // Rotate placeholder examples
    useEffect(() => {
        const interval = setInterval(() => {
            setPlaceholderIndex((prev) => (prev + 1) % placeholderExamples.length);
        }, 3000);
        return () => clearInterval(interval);
    }, []);

    const handleSubmit = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!query.trim()) return;

        setIsLoading(true);

        // Navigate to search with AI query
        if (onSearch) {
            onSearch(query);
        } else {
            navigate(`/buscar?ai=${encodeURIComponent(query)}`);
        }

        setIsLoading(false);
    };

    const handlePopularSearch = (searchLabel: string) => {
        setQuery(searchLabel);
        navigate(`/buscar?ai=${encodeURIComponent(searchLabel)}`);
    };

    return (
        <div className={cn("w-full max-w-3xl mx-auto", className)}>
            {/* AI Search Input */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
            >
                <form onSubmit={handleSubmit} className="relative">
                    {/* Glow effect */}
                    <div
                        className={cn(
                            "absolute -inset-1 rounded-2xl bg-gradient-to-r from-purple-600/30 via-pink-500/30 to-purple-600/30 blur-xl transition-opacity duration-500",
                            isFocused ? "opacity-100" : "opacity-50"
                        )}
                    />

                    {/* Input container */}
                    <div
                        className={cn(
                            "relative flex items-center gap-3 p-2 pl-5 rounded-2xl",
                            "bg-card/80 backdrop-blur-xl",
                            "border-2 transition-all duration-300",
                            isFocused
                                ? "border-purple-500/50 shadow-[0_0_30px_rgba(139,92,246,0.3)]"
                                : "border-border/50 hover:border-border"
                        )}
                    >
                        {/* AI Sparkle Icon */}
                        <motion.div
                            animate={{
                                rotate: isFocused ? [0, 15, -15, 0] : 0,
                                scale: isFocused ? [1, 1.1, 1] : 1
                            }}
                            transition={{ duration: 0.5 }}
                        >
                            <Sparkles
                                className={cn(
                                    "w-5 h-5 transition-colors duration-300",
                                    isFocused ? "text-purple-400" : "text-muted-foreground"
                                )}
                            />
                        </motion.div>

                        {/* Input */}
                        <input
                            ref={inputRef}
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onFocus={() => setIsFocused(true)}
                            onBlur={() => setIsFocused(false)}
                            placeholder={`Ex: ${placeholderExamples[placeholderIndex]}`}
                            className={cn(
                                "flex-1 bg-transparent text-foreground placeholder:text-muted-foreground/70",
                                "text-base md:text-lg py-3 outline-none"
                            )}
                        />

                        {/* Voice button (future feature) */}
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="hidden md:flex text-muted-foreground hover:text-foreground"
                            disabled
                        >
                            <Mic className="w-5 h-5" />
                        </Button>

                        {/* Submit button */}
                        <Button
                            type="submit"
                            disabled={isLoading || !query.trim()}
                            className={cn(
                                "h-11 px-5 rounded-xl font-medium",
                                "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500",
                                "text-white shadow-lg shadow-purple-500/25",
                                "transition-all duration-300",
                                "disabled:opacity-50 disabled:cursor-not-allowed"
                            )}
                        >
                            {isLoading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <>
                                    <span className="hidden sm:inline mr-2">Buscar com IA</span>
                                    <Search className="w-5 h-5 sm:hidden" />
                                    <ArrowRight className="w-4 h-4 hidden sm:inline" />
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </motion.div>

            {/* Popular searches */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="mt-6 flex flex-wrap justify-center gap-2"
            >
                <span className="text-sm text-muted-foreground mr-2">Popular:</span>
                {popularSearches.map((search, index) => (
                    <motion.button
                        key={search.label}
                        onClick={() => handlePopularSearch(search.label)}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.5 + index * 0.1 }}
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        className={cn(
                            "px-3 py-1.5 rounded-full text-sm",
                            "bg-card/60 backdrop-blur border border-border/50",
                            "text-muted-foreground hover:text-foreground",
                            "hover:border-purple-500/30 hover:bg-purple-500/10",
                            "transition-all duration-200"
                        )}
                    >
                        <span className="mr-1.5">{search.icon}</span>
                        {search.label}
                    </motion.button>
                ))}
            </motion.div>

            {/* AI Hint */}
            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.6 }}
                className="text-center text-sm text-muted-foreground mt-4"
            >
                <Sparkles className="w-4 h-4 inline mr-1.5 text-purple-400" />
                Descreva o carro dos seus sonhos e a IA encontra as melhores opções
            </motion.p>
        </div>
    );
}
