declare module "@caffeine/blob-storage" {
  export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
  }

  export function useBlobStorage(): {
    uploadFile: (file: File | Blob | Uint8Array) => Promise<string>;
    getBlobUrl: (id: string) => string;
  };
}
