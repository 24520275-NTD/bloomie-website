export async function POST() {
  return Response.json(
    { error: "Thanh toán qua payOS hiện không khả dụng." },
    { status: 410 },
  );
}
