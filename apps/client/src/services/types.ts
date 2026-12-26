import { HTMLElementType, JSX } from "react";

export type UnboxPromise<T extends Promise<any>> =
  T extends Promise<infer U> ? U : never;

export enum Precision {
  hour = "hour",
  day = "day",
  week = "week",
  month = "month",
  year = "year",
}

export type HTMLTag = HTMLElementType;
export type HTMLProps<T extends HTMLTag> = JSX.IntrinsicElements[T];
