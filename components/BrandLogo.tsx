import { cn } from "@/lib/utils";

interface BrandLogoProps {
    className?: string;
}

const BrandLogo = ({ className }: BrandLogoProps) => (
    <span className={cn("brand-logo-text", className)}>
        <span className="brand-logo-sign">$</span>ignalist
    </span>
);

export default BrandLogo;
