export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="shell min-h-screen">{children}</div>;
}
