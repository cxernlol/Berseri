"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useCart } from "@/context/CartContext";

const CartDrawerPanel = dynamic(() => import("./CartDrawerPanel").then((module) => module.CartDrawer), { ssr: false });

export function CartDrawer() {
  const { isCartOpen } = useCart();
  const [opened, setOpened] = useState(false);
  if (isCartOpen && !opened) setOpened(true);
  return opened ? <CartDrawerPanel /> : null;
}
