const { app } = require("@azure/functions");
const { sql, getPool } = require("../db/db");

app.http("DeleteEmployee", {
    methods: ["DELETE"],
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

            const pool = await getPool();

            const result = await pool.request()
                .input("id", sql.Int, id)
                .query(`
                    DELETE FROM Employee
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
                    message: "Employee deleted successfully"
                }
            };
        } catch (error) {
            context.error("DeleteEmployee error:", error);

            return {
                status: 500,
                jsonBody: {
                    error: "Failed to delete employee"
                }
            };
        }
    }
});