import paho.mqtt.client as mqtt
import json
import asyncio
import asyncpg
from datetime import datetime
import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:Amitpathak@db:5432/evhmi")
MQTT_BROKER = os.getenv("MQTT_BROKER", "mosquitto")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))

class MQTTClient:
    def __init__(self):
        self.client = mqtt.Client()
        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message
        self.db_pool = None
        
    async def init_db(self):
        self.db_pool = await asyncpg.create_pool(DATABASE_URL)
        
    def on_connect(self, client, userdata, flags, rc):
        print(f"Connected to MQTT broker with result code {rc}")
        # Subscribe to all gun topics
        client.subscribe("evcharger/gun/+/status")
        client.subscribe("evcharger/gun/+/data")
        
    def on_message(self, client, userdata, msg):
        try:
            topic = msg.topic
            payload = json.loads(msg.payload.decode())
            
            # Parse topic to get gun number
            parts = topic.split('/')
            if len(parts) >= 3:
                gun_number = int(parts[2])
                
                if 'status' in topic:
                    asyncio.create_task(self.update_gun_status(gun_number, payload))
                elif 'data' in topic:
                    asyncio.create_task(self.update_gun_data(gun_number, payload))
                    
        except Exception as e:
            print(f"Error processing MQTT message: {e}")
    
    async def update_gun_status(self, gun_number, payload):
        async with self.db_pool.acquire() as db:
            await db.execute(
                "UPDATE guns SET status = $1, last_updated = $2 WHERE gun_number = $3",
                payload.get('status', 'unknown'),
                datetime.utcnow(),
                gun_number
            )
            print(f"Updated gun {gun_number} status: {payload.get('status')}")
    
    async def update_gun_data(self, gun_number, payload):
        async with self.db_pool.acquire() as db:
            await db.execute(
                """UPDATE guns SET 
                   voltage_volts = $1, 
                   current_amps = $2, 
                   power_kw = $3,
                   energy_kwh = $4,
                   soc_percent = $5,
                   temperature_celsius = $6,
                   last_updated = $7
                   WHERE gun_number = $8""",
                payload.get('voltage', 0),
                payload.get('current', 0),
                payload.get('power', 0),
                payload.get('energy', 0),
                payload.get('soc', 0),
                payload.get('temperature', 0),
                datetime.utcnow(),
                gun_number
            )
            
            # Store in energy_data table
            gun_id = await db.fetchval("SELECT id FROM guns WHERE gun_number = $1", gun_number)
            if gun_id:
                await db.execute(
                    """INSERT INTO energy_data 
                       (gun_id, voltage_v, current_a, power_kw, energy_kwh, temperature_c)
                       VALUES ($1, $2, $3, $4, $5, $6)""",
                    gun_id,
                    payload.get('voltage', 0),
                    payload.get('current', 0),
                    payload.get('power', 0),
                    payload.get('energy', 0),
                    payload.get('temperature', 0)
                )
    
    async def publish_command(self, gun_number, command, params=None):
        topic = f"evcharger/gun/{gun_number}/command"
        payload = {
            "command": command,
            "params": params or {},
            "timestamp": datetime.utcnow().isoformat()
        }
        self.client.publish(topic, json.dumps(payload))
        print(f"Published command to gun {gun_number}: {command}")
    
    def connect(self):
        try:
            self.client.connect(MQTT_BROKER, MQTT_PORT, 60)
            self.client.loop_start()
            print(f"MQTT Client connected to {MQTT_BROKER}:{MQTT_PORT}")
        except Exception as e:
            print(f"Failed to connect to MQTT broker: {e}")
    
    def disconnect(self):
        self.client.loop_stop()
        self.client.disconnect()

async def main():
    mqtt_client = MQTTClient()
    await mqtt_client.init_db()
    mqtt_client.connect()
    
    # Keep running
    try:
        while True:
            await asyncio.sleep(1)
    except KeyboardInterrupt:
        print("Shutting down MQTT client...")
        mqtt_client.disconnect()
        await mqtt_client.db_pool.close()

if __name__ == "__main__":
    asyncio.run(main())
