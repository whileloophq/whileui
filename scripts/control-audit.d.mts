import type { Page } from '@playwright/test';

export declare const INTERACTIVE: string;
export declare function audit(options: { selector: string; scope?: string }): string[];
export declare function focusWalk(page: Page): Promise<string[]>;
export declare function clippedText(options?: { scope?: string }): string[];
