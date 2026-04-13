import { NextResponse } from "next/server";
import { trips } from "@/lib/dummyTrips";

export async function GET() {
  return NextResponse.json(trips);
}