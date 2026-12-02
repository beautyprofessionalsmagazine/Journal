export type Lookbook = {
  title?: string;
  issuedOn?: string;
  coverUrl?: string;
  pageCount?: number;
  id: string;
  issueYear: number;
  issueMonth: number;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  updatedAt: Date;
};

export type LookbookActionResult =
  | { status: "idle"; message: "" }
  | { status: "success"; message: string; lookbook?: Lookbook }
  | { status: "error"; message: string };
