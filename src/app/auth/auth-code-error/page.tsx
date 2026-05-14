import Link from "next/link";

export default function AuthCodeErrorPage() {
  return (
    <div className="container stack-lg" style={{ paddingBlock: "4rem" }}>
      <h1 className="text-display" style={{ fontSize: "1.75rem" }}>
        Could not confirm sign-in
      </h1>
      <p className="text-muted">
        The auth link may have expired or already been used. Start again from
        the home page.
      </p>
      <Link href="/" className="btn btn-primary">
        Back to sign in
      </Link>
    </div>
  );
}
