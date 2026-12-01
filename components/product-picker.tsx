"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { matchesProduct, money, type Product } from "@/lib/invoice-layout";

export function ProductPicker({ products, onPick }: { products: Product[]; onPick: (product: Product) => void }) {
  const [open, setOpen] = useState(false);
  // Same matching as the product database and invoice item search.
  const matches = (value: string, search: string) => {
    const product = products[Number(value.replace("product-", ""))];
    return product && matchesProduct(product, search) ? 1 : 0;
  };
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>
      <button type="button" className="product-picker" aria-label="Add item from product database"><Plus aria-hidden="true"/> Add from database</button>
    </PopoverTrigger>
    <PopoverContent align="end" className="product-picker-panel">
      <Command filter={matches}>
        <CommandInput placeholder="Search name, code, brand or size" aria-label="Search products"/>
        <CommandList>
          <CommandEmpty>No matching products</CommandEmpty>
          {products.map((product, index) => {
            const detail = [product.brand, product.specification, product.code].filter(Boolean).join(" · ");
            return <CommandItem key={product.id ?? index} value={`product-${index}`}
              onSelect={() => { onPick(product); setOpen(false); }}>
              <span className="product-option"><b>{product.name}</b>{detail && <small>{detail}</small>}</span>
              <span className="product-option-price figure">Tk {money(product.price)}</span>
            </CommandItem>;
          })}
        </CommandList>
      </Command>
    </PopoverContent>
  </Popover>;
}
