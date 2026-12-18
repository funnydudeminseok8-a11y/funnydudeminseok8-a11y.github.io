export declare const categories: readonly string[];

export declare const units: Readonly<Record<string, readonly string[]>>;

export declare function convert(value: number, from: string, to: string): number;

export interface FormatBytesOptions {
  /** Use 1024-based units (KiB, MiB, ...). Default false. */
  binary?: boolean;
  /** Digits after the decimal point for scaled units. Default 2. */
  decimals?: number;
}

export declare function formatBytes(bytes: number, options?: FormatBytesOptions): string;

declare const _default: {
  convert: typeof convert;
  formatBytes: typeof formatBytes;
  categories: typeof categories;
  units: typeof units;
};

export default _default;
