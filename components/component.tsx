"use client"

import { ElementType, forwardRef, HTMLAttributes, ReactNode } from "react";

interface Props extends HTMLAttributes<HTMLElement> {
    children?: ReactNode;
    component?: ElementType;
}

export const Component = forwardRef<HTMLAttributes<HTMLElement>, Props>(({ children, component: Component = "div", ...rest }: Props, ref) => {
    return (
        <Component
            {...rest}
            ref={ref}
            suppresshydratationwarning="true"
        >
            {children}
        </Component>
    );
});