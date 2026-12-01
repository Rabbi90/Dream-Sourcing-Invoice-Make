"use client";

import { useRef, useState } from "react";
import { Search } from "lucide-react";
import { Command as CommandPrimitive } from "cmdk";
import { matchesProduct, money, type Product } from "@/lib/invoice-layout";

// Always-visible product search: type, then Enter (or click) adds the highlighted
// product. The box clears and keeps focus so several items can be added in a row.
export function QuickAdd({ products, onPick }: { products: Product[]; onPick: (product: Product) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const showList = open && query.trim().length > 0;
  const matches = (value: string, search: string) => {
    const product = products[Number(value.replace("product-", ""))];
    return product && matchesProduct(product, search) ? 1 : 0;
  };
  const pick = (product: Product) => {
    if (!query.trim()) return;
    onPick(product);
    setQuery("");
    setAdded(`Added ${product.name}`);
    input.current?.focus();
  };
  return <CommandPrimitive className="quick-add" filter={matches} loop label="Quick add product"
    onKeyDown={event => { if (event.key === "Escape") { setOpen(false); setQuery(""); } }}>
    <div className="search-field">
      <Search aria-hidden="true"/>
      <CommandPrimitive.Input ref={input} className="quick-add-input" value={query} placeholder="Type a product to add it"
        aria-label="Quick add product" onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onValueChange={value => { setQuery(value); setOpen(true); setAdded(""); }}/>
    </div>
    <CommandPrimitive.List className="quick-add-list" data-open={showList ? "" : undefined}>
      <CommandPrimitive.Empty className="quick-add-empty">No matching products</CommandPrimitive.Empty>
      {products.map((product, index) => {
        const detail = [product.brand, product.specification, product.code].filter(Boolean).join(" · ");
        // Keep focus in the input when an option is clicked.
        return <CommandPrimitive.Item key={product.id ?? index} value={`product-${index}`} onMouseDown={event => event.preventDefault()} onSelect={() => pick(product)}>
          <span className="product-option"><b>{product.name}</b>{detail && <small>{detail}</small>}</span>
          <span className="product-option-price figure">Tk {money(product.price)}</span>
        </CommandPrimitive.Item>;
      })}
    </CommandPrimitive.List>
    <p className="quick-add-status" aria-live="polite">{added || (showList ? "Enter adds the highlighted product" : "")}</p>
  </CommandPrimitive>;
}
