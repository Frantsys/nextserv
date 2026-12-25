import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

// clip: o aviso escondido abaixo da tela não pode rolar a página ao receber o foco
const NO_PAGE_SCROLL = "html, body { overflow: clip !important; }";

// anel azul com vão branco: aparece sobre branco e sobre azul. Os campos têm o próprio
const FOCUS = `
:focus-visible:not(input) { outline: 2px solid #2563EB; outline-offset: 2px; box-shadow: 0 0 0 2px #ffffff !important; }
input:focus-visible { outline: none; }
`;

/** Página que envolve o app na web. */
export default function Root({ children }: PropsWithChildren) {
    return (
        <html lang="pt-BR">
            <head>
                <meta charSet="utf-8" />
                <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
                <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
                <ScrollViewStyleReset />
                <style dangerouslySetInnerHTML={{ __html: NO_PAGE_SCROLL + FOCUS }} />
            </head>
            <body>{children}</body>
        </html>
    );
}
