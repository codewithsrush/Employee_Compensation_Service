# Employee Compensation Service

## Overview

Employee Compensation Service is a backend REST API built using Azure Functions, Node.js and Azure SQL Database.

The service provides employee and department data management through HTTP-triggered Azure Functions and provides compensation reporting APIs.

All database reads and writes are handled through the Azure Functions layer.

## Tech Stack

* Node.js
* JavaScript
* Azure Functions
* Azure SQL Database
* Microsoft SQL Server
* `mssql` Node.js package
* GitHub

## Architecture

```text
Client / Postman
       |
       v
Azure Function App
       |
       v
Node.js Azure Functions
       |
       v
Azure SQL Database
   /           \
Employee     Department
```

## Database Schema

### Department

* DepartmentID - Primary Key
* DepartmentName - Department name
* Location - Office/site location

### Employee

* EmployeeID - Primary Key, Identity
* FirstName
* LastName
* DepartmentID - Foreign Key
* Salary
* Bonus - Nullable
* HireDate

Employee.DepartmentID references Department.DepartmentID.

## Project Structure

```text
employee-compensation-service/
|
├── sql/
│   ├── schema.sql
│   └── seed.sql
|
├── src/
│   ├── db/
│   │   └── db.js
│   |
│   ├── functions/
│   │   ├── createEmployee.js
│   │   ├── deleteEmployee.js
│   │   ├── getEmployee.js
│   │   ├── getEmployees.js
│   │   ├── updateEmployee.js
│   │   └── compensationReports.js
│   |
│   └── utils/
|
├── host.json
├── package.json
├── package-lock.json
└── .gitignore
```

## Environment Variables

The SQL connection string is not hardcoded in the application.

For local development, configure it in `local.settings.json`:

```text
SQL_CONNECTION_STRING=<Azure SQL connection string>
```

`local.settings.json` must not be committed to source control.

For Azure deployment, the connection string is configured through Function App application settings.

## Running Locally

### Install dependencies

```bash
npm install
```

### Start Azure Functions

```bash
npx func start
```

The APIs are then available under:

```text
http://localhost:7071/api/
```

## Employee APIs

### Create Employee

```http
POST /api/employees
```

Example request:

```json
{
  "firstName": "Test",
  "lastName": "Employee",
  "departmentId": 1,
  "salary": 700000,
  "bonus": 35000,
  "hireDate": "2026-08-13"
}
```

### Get All Employees

```http
GET /api/employees
```

### Filter Employees by Department

```http
GET /api/employees?departmentId=1
```

### Get Employee by ID

```http
GET /api/employees/{id}
```

### Update Employee

```http
PUT /api/employees/{id}
```

### Delete Employee

```http
DELETE /api/employees/{id}
```

## Compensation Reporting APIs

### Total Bonus

```http
GET /api/reports/total-bonus
```

Returns the total bonus across the company. NULL bonuses are treated as zero.

### Employees Without Bonus

```http
GET /api/reports/no-bonus
```

Returns employees whose bonus is NULL or zero.

### Bonus Percentage

```http
GET /api/reports/bonus-percentage
```

Returns bonus as a percentage of salary, rounded to two decimal places.

### Department Bonus Comparison

```http
GET /api/reports/department-bonus
```

Returns departments where total bonus exceeds the department's average salary.

### Bonus Ranking

```http
GET /api/reports/bonus-ranking
```

Ranks employees by bonus amount. Employees without bonuses are placed last.

### Highest Salary

```http
GET /api/reports/highest-salary
```

Returns the employee with the highest base salary and determines whether the same employee also has the highest total compensation.

## NULL Bonus Handling

The Bonus column is nullable because an employee may not receive a bonus.

SQL `COALESCE` is used where NULL bonuses need to be treated as zero.

For example:

```sql
COALESCE(Bonus, 0)
```

This ensures compensation calculations do not incorrectly exclude employees without bonuses.

## Error Handling

The API returns appropriate HTTP status codes:

* `200` - Successful request
* `201` - Resource created
* `400` - Invalid request
* `404` - Resource not found
* `500` - Unexpected server/database error

## Security and Configuration

Database credentials and connection strings are stored in environment/application settings instead of being hardcoded in source code.

`local.settings.json` is excluded from Git using `.gitignore`.

## Deployment

The application is deployed to Azure Functions.

The Azure Function App connects to the Azure SQL Database using the configured `SQL_CONNECTION_STRING` application setting.

## Design Decisions

### SQL Database

Azure SQL was selected because the assignment requires a SQL-backed service and Azure SQL integrates naturally with Azure Functions.

### Nullable Bonus

NULL is preserved in the database because it represents an employee who has not received a bonus.

### Parameterized Queries

SQL parameters are used through the `mssql` package to avoid directly concatenating user-provided values into SQL queries.

### 5% Default Bonus

The optional 5% default bonus was not persisted into the database because NULL has business meaning. A calculated default should not overwrite the actual awarded bonus value.

## Source Code

GitHub repository:

https://github.com/codewithsrush/Employee_Compensation_Service
