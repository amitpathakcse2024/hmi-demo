from pymodbus.client import ModbusTcpClient
from pymodbus.exceptions import ModbusException
import asyncio
import asyncpg
from datetime import datetime
import os
import struct

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:Amitpathak@localhost:5432/evhmi")
MODBUS_HOST = os.getenv("MODBUS_HOST", "localhost")
MODBUS_PORT = int(os.getenv("MODBUS_PORT", "502"))

class ModbusClient:
    def __init__(self):
        self.client = ModbusTcpClient(MODBUS_HOST, port=MODBUS_PORT)
        self.db_pool = None
        self.is_running = False
        
    async def init_db(self):
        self.db_pool = await asyncpg.create_pool(DATABASE_URL)
    
    def connect(self):
        try:
            if self.client.connect():
                print(f"Connected to Modbus device at {MODBUS_HOST}:{MODBUS_PORT}")
                return True
            else:
                print("Failed to connect to Modbus device")
                return False
        except Exception as e:
            print(f"Modbus connection error: {e}")
            return False
    
    async def read_meter_data(self, meter_id, modbus_address):
        """Read energy meter data via Modbus"""
        try:
            # Read holding registers (adjust register addresses based on your meter)
            # Typical energy meter register map:
            # 0-1: Voltage (2 registers, float)
            # 2-3: Current (2 registers, float)
            # 4-5: Active Power (2 registers, float)
            # 6-7: Energy (2 registers, float)
            # 8: Power Factor
            # 9: Frequency
            
            result = self.client.read_holding_registers(
                address=0,
                count=20,
                slave=modbus_address
            )
            
            if result.isError():
                print(f"Error reading from meter {meter_id}")
                return None
            
            registers = result.registers
            
            # Parse data (example for float values stored in 2 registers)
            def parse_float(reg1, reg2):
                bytes_data = struct.pack('>HH', reg1, reg2)
                return struct.unpack('>f', bytes_data)[0]
            
            data = {
                'voltage': parse_float(registers[0], registers[1]),
                'current': parse_float(registers[2], registers[3]),
                'power': parse_float(registers[4], registers[5]),
                'energy': parse_float(registers[6], registers[7]),
                'power_factor': registers[8] / 1000.0,
                'frequency': registers[9] / 100.0
            }
            
            return data
            
        except ModbusException as e:
            print(f"Modbus exception reading meter {meter_id}: {e}")
            return None
        except Exception as e:
            print(f"Error reading meter {meter_id}: {e}")
            return None
    
    async def store_meter_data(self, meter_id, data):
        """Store meter data in database"""
        async with self.db_pool.acquire() as db:
            await db.execute(
                """INSERT INTO energy_data 
                   (meter_id, voltage_v, current_a, power_kw, energy_kwh, 
                    power_factor, frequency_hz, timestamp)
                   VALUES ($1, $2, $3, $4, $5, $6, $7, $8)""",
                meter_id,
                data['voltage'],
                data['current'],
                data['power'],
                data['energy'],
                data['power_factor'],
                data['frequency'],
                datetime.utcnow()
            )
            
            # Update last_read timestamp
            await db.execute(
                "UPDATE meters SET last_read = $1 WHERE id = $2",
                datetime.utcnow(),
                meter_id
            )
    
    async def check_alarms(self, meter_id, data):
        """Check for alarm conditions"""
        alarms = []
        
        # Voltage out of range
        if data['voltage'] < 350 or data['voltage'] > 440:
            alarms.append({
                'type': 'alarm',
                'severity': 'high',
                'source': 'modbus',
                'meter_id': meter_id,
                'message': f"Voltage out of range: {data['voltage']}V",
                'details': data
            })
        
        # High current
        if data['current'] > 150:
            alarms.append({
                'type': 'warning',
                'severity': 'medium',
                'source': 'modbus',
                'meter_id': meter_id,
                'message': f"High current detected: {data['current']}A",
                'details': data
            })
        
        # Low power factor
        if data['power_factor'] < 0.85:
            alarms.append({
                'type': 'warning',
                'severity': 'low',
                'source': 'modbus',
                'meter_id': meter_id,
                'message': f"Low power factor: {data['power_factor']}",
                'details': data
            })
        
        # Store alarms
        if alarms:
            async with self.db_pool.acquire() as db:
                for alarm in alarms:
                    await db.execute(
                        """INSERT INTO events 
                           (event_type, severity, source, meter_id, message, details)
                           VALUES ($1, $2, $3, $4, $5, $6)""",
                        alarm['type'],
                        alarm['severity'],
                        alarm['source'],
                        alarm['meter_id'],
                        alarm['message'],
                        alarm['details']
                    )
    
    async def poll_meters(self):
        """Continuously poll all active meters"""
        self.is_running = True
        
        while self.is_running:
            try:
                async with self.db_pool.acquire() as db:
                    meters = await db.fetch(
                        "SELECT id, meter_id, modbus_address FROM meters WHERE is_active = TRUE"
                    )
                
                for meter in meters:
                    data = await self.read_meter_data(meter['id'], meter['modbus_address'])
                    
                    if data:
                        await self.store_meter_data(meter['id'], data)
                        await self.check_alarms(meter['id'], data)
                        print(f"Read meter {meter['meter_id']}: {data['power']:.2f} kW")
                
                # Poll every 5 seconds
                await asyncio.sleep(5)
                
            except Exception as e:
                print(f"Error in poll_meters: {e}")
                await asyncio.sleep(5)
    
    def stop(self):
        self.is_running = False
        if self.client:
            self.client.close()
    
    async def cleanup(self):
        self.stop()
        if self.db_pool:
            await self.db_pool.close()

async def main():
    modbus_client = ModbusClient()
    await modbus_client.init_db()
    
    if modbus_client.connect():
        print("Starting Modbus polling...")
        try:
            await modbus_client.poll_meters()
        except KeyboardInterrupt:
            print("Shutting down Modbus client...")
            await modbus_client.cleanup()
    else:
        print("Failed to start Modbus client")

if __name__ == "__main__":
    asyncio.run(main())
