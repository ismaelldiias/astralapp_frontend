// src/services/productService.ts
import type { CatalogoItem } from "../screens/CatalogoScreen";
import { apiFetch } from "./apiFetch";
import { showErrorToast } from "../utils/toast";
import { executeApiRequest } from "../utils/apiWrapper";
import { getApiCatalogErrorMessage } from "../utils/apiErrorMessage";

/* =========================================================
   TIPOS
========================================================= */

export type AdminCatalogItem = {
  _id: string;
  type: string;
  title: string;
  description: string;
  link_thumbnail: string;
  priceText?: string;
  buttonText: string;
  buttonLink: string;
  groups: string[];          // ids de grupo (vazio ou ["public"] = público)
  start_date: string | null; // ISO UTC
  end_date: string | null;
  is_active: boolean;        // calculado no backend pelo período
};

export type CatalogItemPayload = {
  type: string;
  title: string;
  description: string;
  link_thumbnail: string;
  priceText?: string;
  buttonText: string;
  buttonLink: string;
  groups?: string[];
  start_date?: string | null;
  end_date?: string | null;
};

/* =========================================================
   USUÁRIO: GET /product
   Mantém o contrato antigo: devolve CatalogoItem[] ou LANÇA erro
   (a tela usa o catch para mostrar o estado de erro).
========================================================= */

const productApi = async (): Promise<CatalogoItem[]> => {
  const result = await executeApiRequest<unknown>((signal) =>
    apiFetch("/product", { method: "GET", signal })
  );

  if (!result.success) {
    // Sessão expirada: o fluxo de login trata; a lista fica vazia sem toast
    if (result.error === "http" && result.status === 401) {
      return [];
    }

    const message = getApiCatalogErrorMessage(
      result,
      "Não foi possível carregar os produtos"
    );

    showErrorToast("Erro ao buscar produtos", message);

    // Nunca devolve [] por engano: a tela precisa saber que falhou
    throw new Error(message);
  }

  const json = result.data;

  if (!Array.isArray(json)) {
    showErrorToast("Erro ao buscar produtos", "Resposta inválida do servidor.");
    throw new Error("A API não retornou um array de produtos.");
  }

  return json.map((item: any): CatalogoItem => ({
    _id: item._id,
    type: item.type,
    title: item.title,
    description: item.description,
    link_thumbnail: item.link_thumbnail,
    priceText: item.priceText,
    buttonText: item.buttonText,
    buttonLink: item.buttonLink,
  }));
};

export default productApi;

/* =========================================================
   ADMIN: retornam ApiResponse<T> (sem toast e sem throw).
   Quem chama usa getApiCatalogErrorMessage(result) quando !success.
========================================================= */

// GET /admin/product
export const adminGetProducts = () =>
  executeApiRequest<AdminCatalogItem[]>((signal) =>
    apiFetch("/admin/product", { method: "GET", signal })
  );

// GET /admin/product/:id
export const adminGetProduct = (id: string) =>
  executeApiRequest<AdminCatalogItem>((signal) =>
    apiFetch(`/admin/product/${id}`, { method: "GET", signal })
  );

// POST /admin/product
export const createProduct = (payload: CatalogItemPayload) =>
  executeApiRequest<AdminCatalogItem>((signal) =>
    apiFetch("/admin/product", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    })
  );

// PUT /admin/product/:id
export const adminUpdateProduct = (id: string, payload: CatalogItemPayload) =>
  executeApiRequest<AdminCatalogItem>((signal) =>
    apiFetch(`/admin/product/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    })
  );

// DELETE /admin/product/:id
export const adminDeleteProduct = (id: string) =>
  executeApiRequest<{ message: string }>((signal) =>
    apiFetch(`/admin/product/${id}`, { method: "DELETE", signal })
  );