export const seed = {
  departments: [
    { id: 1, name: "Engineering", head: "Aditi Rao", parent: "—", status: "Active" },
    { id: 2, name: "Facilities", head: "Rohan Mehta", parent: "—", status: "Active" },
    { id: 3, name: "Field Ops (East)", head: "Sana Iqbal", parent: "Field Ops", status: "Inactive" },
  ],
  employees: ["Priya Shah", "Arjun Nair", "Aditi Rao", "Rohan Mehta", "Sana Iqbal"],
  categories: ["Electronics", "Furniture", "Machinery", "Vehicles"],
  assets: [
    { id: 1, tag: "AF-0114", name: "Dell Latitude 7440", category: "Electronics", status: "Allocated", location: "Bengaluru", assignedTo: "Priya Shah", department: "Engineering", condition: "Good", serial: "DL7440-1092", utilization: 88 },
    { id: 2, tag: "AF-0062", name: "Epson Projector", category: "Electronics", status: "Maintenance", location: "HQ Floor 2", assignedTo: "", department: "Facilities", condition: "Fair", serial: "EP-44190", utilization: 72 },
    { id: 3, tag: "AF-0201", name: "Ergonomic Chair", category: "Furniture", status: "Available", location: "Warehouse", assignedTo: "", department: "Facilities", condition: "Good", serial: "CH-88120", utilization: 34 },
    { id: 4, tag: "AF-0087", name: "Toyota Forklift", category: "Machinery", status: "Available", location: "Warehouse", assignedTo: "", department: "Field Ops", condition: "Good", serial: "FL-00917", utilization: 61 },
    { id: 5, tag: "AF-0033", name: "MacBook Pro 14", category: "Electronics", status: "Allocated", location: "Mumbai", assignedTo: "Arjun Nair", department: "Engineering", condition: "Good", serial: "MBP-31342", utilization: 91 },
  ],
  bookings: [{ id: 1, resource: "Conference Room B2", date: "2026-07-12", start: "09:00", end: "10:00", team: "Procurement Team" }],
  maintenance: [
    { id: 1, asset: "AF-0062", title: "Projector bulb not turning on", status: "Pending", tech: "" },
    { id: 2, asset: "AF-0013", title: "AC unit noisy compressor", status: "Approved", tech: "" },
    { id: 3, asset: "AF-0078", title: "Forklift safety check", status: "Technician", tech: "R. Varma" },
    { id: 4, asset: "AF-0097", title: "Printer jam", status: "In progress", tech: "R. Varma" },
    { id: 5, asset: "AF-0873", title: "Chair repair", status: "Resolved", tech: "M. Singh" },
  ],
  audit: [
    { id: 1, tag: "AF-0114", asset: "Dell Latitude 7440", expected: "Desk E12", result: "Verified" },
    { id: 2, tag: "AF-0201", asset: "Ergonomic Chair", expected: "Desk E14", result: "Missing" },
    { id: 3, tag: "AF-0062", asset: "Epson Projector", expected: "Desk E15", result: "Damaged" },
  ],
  transfers: [],
  activities: [
    { id: 1, type: "asset", text: "Laptop AF-0114 allocated to Priya Shah", time: "2 min ago" },
    { id: 2, type: "maintenance", text: "Maintenance request AF-0055 approved", time: "18 min ago" },
    { id: 3, type: "booking", text: "Conference Room B2 booked from 2:00 to 3:00 PM", time: "1 hr ago" },
    { id: 4, type: "transfer", text: "Transfer approved: AF-0033 to Facilities", time: "3 hrs ago" },
    { id: 5, type: "audit", text: "Audit discrepancy flagged: AF-0062 damaged", time: "Yesterday" },
  ],
};
