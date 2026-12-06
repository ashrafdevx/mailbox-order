import { createHash } from "node:crypto";
import { OrderStatus, Provider, Role, type Prisma } from "@prisma/client";
import { hash } from "bcryptjs";
import { prisma } from "../src/repositories/db";

const MAILBOX_PASSWORD = {
	admin: "Admin123!",
	customer: "Customer123!",
	other: "Other123!",
};

const samples = [
	{
		key: "00000000-0000-4000-8000-000000000001",
		domain: "pending.example.com",
		provider: Provider.GOOGLE,
		status: OrderStatus.PENDING,
	},
	{
		key: "00000000-0000-4000-8000-000000000002",
		domain: "provisioning.example.com",
		provider: Provider.GOOGLE,
		status: OrderStatus.PROVISIONING,
	},
	{
		key: "00000000-0000-4000-8000-000000000003",
		domain: "active.example.com",
		provider: Provider.GOOGLE,
		status: OrderStatus.ACTIVE,
	},
	{
		key: "00000000-0000-4000-8000-000000000004",
		domain: "failed.example.com",
		provider: Provider.GOOGLE,
		status: OrderStatus.FAILED,
	},
	{
		key: "00000000-0000-4000-8000-000000000005",
		domain: "microsoft.example.com",
		provider: Provider.MICROSOFT,
		status: OrderStatus.ACTIVE,
	},
] satisfies Array<{
	key: string;
	domain: string;
	provider: Provider;
	status: OrderStatus;
}>;

async function seedSampleOrder(
	customerId: string,
	sample: (typeof samples)[number],
): Promise<void> {
	const mailboxCount = 2;
	const requestHash = createHash("sha256")
		.update(`${sample.domain}|${sample.provider}|${mailboxCount}`)
		.digest("hex");
	const lockedAt =
		sample.status === OrderStatus.PROVISIONING ? new Date() : null;

	await prisma.$transaction(async (transaction) => {
		const order = await transaction.order.upsert({
			where: {
				customerId_idempotencyKey: {
					customerId,
					idempotencyKey: sample.key,
				},
			},
			create: {
				domain: sample.domain,
				provider: sample.provider,
				mailboxCount,
				status: sample.status,
				customerId,
				idempotencyKey: sample.key,
				requestHash,
				lockedAt,
				lockedBy: lockedAt ? "seed-worker" : null,
			},
			update: {
				domain: sample.domain,
				provider: sample.provider,
				mailboxCount,
				status: sample.status,
				requestHash,
				lockedAt,
				lockedBy: lockedAt ? "seed-worker" : null,
			},
		});

		await transaction.mailbox.deleteMany({ where: { orderId: order.id } });
		await transaction.auditLog.deleteMany({ where: { orderId: order.id } });

		const mailboxError =
			sample.status === OrderStatus.FAILED ? "Seeded provisioning failure" : null;
		await transaction.mailbox.createMany({
			data: Array.from({ length: mailboxCount }, (_, index) => ({
				orderId: order.id,
				email: `user${index + 1}@${sample.domain}`,
				status: sample.status,
				error: mailboxError,
			})),
		});

		const auditLogs: Prisma.AuditLogCreateManyInput[] = [
			{
				orderId: order.id,
				fromStatus: null,
				toStatus: OrderStatus.PENDING,
				actorId: customerId,
				reason: "Seeded sample order",
			},
		];

		if (sample.status !== OrderStatus.PENDING) {
			auditLogs.push({
				orderId: order.id,
				fromStatus: OrderStatus.PENDING,
				toStatus: OrderStatus.PROVISIONING,
				actorId: null,
				reason: "Seeded sample provisioning",
			});
		}

		if (
			sample.status === OrderStatus.ACTIVE ||
			sample.status === OrderStatus.FAILED
		) {
			auditLogs.push({
				orderId: order.id,
				fromStatus: OrderStatus.PROVISIONING,
				toStatus: sample.status,
				actorId: null,
				reason: "Seeded sample completion",
			});
		}

		await transaction.auditLog.createMany({ data: auditLogs });
	});
}

async function main(): Promise<void> {
	try {
		const [adminPassword, customerPassword, otherPassword] = await Promise.all([
			hash(MAILBOX_PASSWORD.admin, 10),
			hash(MAILBOX_PASSWORD.customer, 10),
			hash(MAILBOX_PASSWORD.other, 10),
		]);

		const admin = await prisma.user.upsert({
			where: { email: "admin@test.com" },
			create: {
				email: "admin@test.com",
				password: adminPassword,
				role: Role.ADMIN,
			},
			update: { password: adminPassword, role: Role.ADMIN },
		});

		const customer = await prisma.user.upsert({
			where: { email: "customer@test.com" },
			create: {
				email: "customer@test.com",
				password: customerPassword,
				role: Role.CUSTOMER,
			},
			update: { password: customerPassword, role: Role.CUSTOMER },
		});

		await prisma.user.upsert({
			where: { email: "other@test.com" },
			create: {
				email: "other@test.com",
				password: otherPassword,
				role: Role.CUSTOMER,
			},
			update: { password: otherPassword, role: Role.CUSTOMER },
		});

		for (const sample of samples) {
			await seedSampleOrder(customer.id, sample);
		}

		console.info(`Seeded admin ${admin.email} and ${samples.length} sample orders`);
	} finally {
		await prisma.$disconnect();
	}
}

main().catch((error: unknown) => {
	console.error("Seed failed", error);
	process.exitCode = 1;
});
