import { cn } from "@/lib/utils";

interface BrandLogoProps {
    className?: string;
}

const BrandLogo = ({ className }: BrandLogoProps) => (
    <span className={cn("brand-logo-text", className)} role="img" aria-label="Signalist">$ignalist</span>
);

export default BrandLogo;
