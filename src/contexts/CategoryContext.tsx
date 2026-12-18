import React, { createContext, useContext, useState, ReactNode, } from "react";

export type CategorySource = "artigo" | "youtube";

type CategoriesContextType = {

  artigoCategories: string[];
  youtubeCategories: string[];

  getCategories: (source: CategorySource) => string[];

  setCategories: (
    source: CategorySource,
    codes: string[]
  ) => void;

  clearCategories: (source: CategorySource) => void;
};

const CategoriesContext = createContext<CategoriesContextType | undefined>(undefined);

type CategoriesProviderProps = {
  children: ReactNode;
};

export function CategoriesProvider({ children, }: CategoriesProviderProps) {

  const [artigoCategories, setArtigoCategories] =
    useState<string[]>([]);

  const [youtubeCategories, setYoutubeCategories] =
    useState<string[]>([]);

  function getCategories(source: CategorySource): string[] {
    if (source === "artigo") {
      return artigoCategories;
    }

    return youtubeCategories;
  }

  function setCategories( source: CategorySource, codes: string[] ) {
    if (source === "artigo") {
      setArtigoCategories(codes);
      return;
    }
    setYoutubeCategories(codes);
  }

  function clearCategories(source: CategorySource) {
    if (source === "artigo") {
      setArtigoCategories([]);
      return;
    }
    setYoutubeCategories([]);
  }

  return (
    <CategoriesContext.Provider
      value={{
        artigoCategories,
        youtubeCategories,
        getCategories,
        setCategories,
        clearCategories,
      }}
    >
      {children}
    </CategoriesContext.Provider>
  );
}

export function useCategories() {
  
  const context = useContext(CategoriesContext);

  if (!context) {
    throw new Error(
      "useCategories deve ser usado dentro de CategoriesProvider"
    );
  }

  return context;
}
