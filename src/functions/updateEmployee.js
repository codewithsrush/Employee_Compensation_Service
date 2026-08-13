const { app } = require("@azure/functions");
const { sql, getPool } = require("../db/db");

app.http("UpdateEmployee", {
    methods: ["PUT"],
    authLevel: "anonymous",
    route: "employees/{id}",
    handler: async (request, context) => {
        try {
            const id = parseInt(request.params.id);

            if (isNaN(id)) {
                return {
                    status: 400,
                    jsonBody: { error: "Invalid employee ID" }
                };
            }

            const body = await request.json();

            const {
                firstName,
                lastName,
                departmentId,
                salary,
                bonus,
                hireDate
            } = body;

            const pool = await getPool();

            const result = await pool.request()
                .input("id", sql.Int, id)
                .input("firstName", sql.VarChar(50), firstName ?? null)
                .input("lastName", sql.VarChar(50), lastName ?? null)
                .input("departmentId", sql.Int, departmentId ?? null)
                .input("salary", sql.Decimal(12, 2), salary ?? null)
                .input("bonus", sql.Decimal(12, 2), bonus ?? null)
                .input("hireDate", sql.Date, hireDate ?? null)
                .query(`
                    UPDATE Employee
                    SET
                        FirstName = COALESCE(@firstName, FirstName),
                        LastName = COALESCE(@lastName, LastName),
                        DepartmentID = COALESCE(@departmentId, DepartmentID),
                        Salary = COALESCE(@salary, Salary),
                        Bonus = @bonus,
                        HireDate = COALESCE(@hireDate, HireDate)
                    WHERE EmployeeID = @id
                `);

            if (result.rowsAffected[0] === 0) {
                return {
                    status: 404,
                    jsonBody: { error: "Employee not found" }
                };
            }

            return {
                status: 200,
                jsonBody: {
                    message: "Employee updated successfully"
                }
            };
        } catch (error) {
            context.error("UpdateEmployee error:", error);

            return {
                status: 500,
                jsonBody: {
                    error: "Failed to update employee"
                }
            };
        }
    }
});