// O Expo não traz os tipos do react-dom; só o mapa da web usa isto
declare module "react-dom" {
    import { ReactNode, ReactPortal } from "react";
    export function createPortal(children: ReactNode, container: Element): ReactPortal;
}
