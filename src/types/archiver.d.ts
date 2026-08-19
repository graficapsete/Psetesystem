declare module "archiver" {
  import { Transform } from "stream";

  interface ZipArchiveOptions {
    zlib?: { level?: number };
    highWaterMark?: number;
    statConcurrency?: number;
  }

  interface EntryData {
    name: string;
  }

  export class Archiver extends Transform {
    file(filepath: string, data: EntryData): this;
    append(source: Buffer | NodeJS.ReadableStream | string, data: EntryData): this;
    finalize(): Promise<void>;
    pointer(): number;
  }

  export class ZipArchive extends Archiver {
    constructor(options?: ZipArchiveOptions);
  }
}
