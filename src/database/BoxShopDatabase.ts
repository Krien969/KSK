export class BoxShopDatabase{

	public static path: string = "plugins/KSK/data/BoxShop.db";
	public static db: DBSession;

	public static init(){
		try{
			this.db = new DBSession("sqlite3", {
				path: this.path,
				create: true
			})
			this.db.execute(`
				CREATE TABLE IF NOT EXISTS shops (
    				id INTEGER PRIMARY KEY AUTOINCREMENT,
    				player_xuid TEXT NOT NULL,
    				pos TEXT UNIQUE NOT NULL,
    				name TEXT UNIQUE NOT NULL,
					player_name TEXT NOT NULL
				);
			`);
			this.db.execute(`
				CREATE TABLE IF NOT EXISTS shop_items (
    				id INTEGER PRIMARY KEY AUTOINCREMENT,
    				from_shop INTEGER NOT NULL,
    				name TEXT NOT NULL,
    				NBT TEXT,
    				price INTEGER NOT NULL,
    				introduce TEXT,
    				count INTEGER NOT NULL
				);
			`);
			colorLog("green", "BoxShopDatabase类初始化完成，共两张表格: [shops, shop_items]");
		} catch (e){
			colorLog("red", `BoxShopDatabase类初始化失败: ${e}`);
		}
	}

	// 创建商店
	public static createShop(xuid: string, pos: IntPos, name: string, playerName: string){
		try{
			const preQuery = this.db.prepare("insert into shops(player_xuid, pos, name, player_name) values (?,?,?,?);")
			preQuery.bind([xuid, `${pos.x},${pos.y},${pos.z}`, name, playerName]);
			preQuery.execute();
			return true;
		} catch (e){
			colorLog("red", `xuid: ${xuid} 创建商店 ${name}失败: ${e}`);
			return false;
		}
	}

	// 获取所有商店
	public static getAllShops(xuid: string | undefined){
		try{
			let preQuery = this.db.prepare("select * from shops");
			if (xuid){
				preQuery = this.db.prepare("select * from shops where player_xuid = ?");
				preQuery.bind([xuid]);
			}
			const resultArr = preQuery.execute()
				.fetchAll();
			if (resultArr) resultArr.shift();
			return resultArr;
		} catch (e) {
			colorLog("red", `获取 ${xuid ? `xuid: ${xuid}的所有商店` : "所有商店"} 失败: ${e}`);
			return [];
		}
	}

	// 获取某个商店的信息
	public static getShop(xuid: string, pos: string){
		try{
			const preQuery = this.db.prepare("select * from shops where player_xuid = ? and pos = ?");
			preQuery.bind([xuid, pos]);
			const resultArr = preQuery.execute().fetchAll();
			if (resultArr) resultArr.shift();
			return resultArr;
		} catch (e) {
			colorLog("red", `获取 XUID:${xuid} 玩家在 ${pos} 位置的商店信息失败: ${e}`);
			return [];
		}
	}

	// 删除商品
	public static deleteShop(xuid: string, pos: IntPos){
		try{
			const preQuery = this.db.prepare("delete from shops where player_xuid = ? and pos = ?");
			preQuery.bind([xuid, `${pos.x},${pos.y},${pos.z}`]);
			preQuery.execute();
			return true;
		} catch (e) {
			colorLog("red", `xuid: ${xuid} 删除商店失败: ${e}`);
			return false;
		}
	}

	// 上架物品
	public static putOnItems(name: string, NBT: string, count: number, price: number, introduce: string, shopId: number){
		try{
			const preQuery = this.db.prepare("insert into shop_items(from_shop, name, NBT, price, introduce, count) values (?,?,?,?,?,?)");
			preQuery.bind([shopId, name, NBT, price, introduce, count]);
			preQuery.execute();
			return true;
		} catch (e) {
			colorLog("red", `ID-${shopId} 商店上架物品 ${name}*${count} 失败: ${e}`);
			return false;
		}
	}

	// 补货
	public static restock(id: number, add: number, shopId: number){
		try{
			const preQuery = this.db.prepare("update shop_items set count = count + ? where id = ? and from_shop = ?");
			preQuery.bind([add, id, shopId]);
			preQuery.execute();
			return true;
		} catch (e) {
			colorLog("red", `ID-${shopId} 商店补充 ID:${id} *${add} 物品 失败: ${e}`);
			return false;
		}
	}

	// 获取所有商品
	public static getAllItems(shopId: number){
		try{
			const preQuery = this.db.prepare("select * from shop_items where from_shop = ?");
			preQuery.bind([shopId]);
			const resultArr = preQuery.execute().fetchAll();
			if (resultArr) resultArr.shift();
			return resultArr;
		} catch (e){
			colorLog("red", `获取 ID-${shopId} 商店的在售物品失败: ${e}`);
			return [];
		}
	}

	// 购买商品（返回所需支付的金额）
	public static buy(shopId: number, id: number, count: number){
		try{
			const getItemPreQuery = this.db.prepare("select * from shop_items where id = ? and from_shop = ?");
			getItemPreQuery.bind([id, shopId]);
			const item = getItemPreQuery.execute().fetchAll();
			item.shift();
			const price: number = item[0][4] as unknown as number;
			const updatePreQuery = this.db.prepare("update shop_items set count = count - ? where id = ? and from_shop = ?");
			updatePreQuery.bind([count, id, shopId]);
			updatePreQuery.execute();
			return count * price;
		} catch (e) {
			colorLog("red", `购买 ID-${shopId} 商店的 ID-${id} 商品时发生错误: ${e}`);
			return null;
		}
	}

	// 下架商品
	public static deleteItems(shopId: number, id: number){
		try{
			const preQuery = this.db.prepare("delete from shop_items where from_shop = ? and id = ?");
			preQuery.bind([shopId, id]);
			preQuery.execute();
			return true;
		} catch (e) {
			colorLog("red", `下架 ID-${shopId} 商店的 ID-${id} 商品时发生错误: ${e}`);
			return false;
		}
	}

	// 改价
	public static changePrice(shopId: number, id: number, price: number){
		try{
			const preQuery = this.db.prepare("update shop_items set price = ? where from_shop = ? and id = ?");
			preQuery.bind([price, shopId, id]);
			preQuery.execute();
			return true;
		} catch (e) {
			colorLog("red", `为 ID-${shopId} 商店的 ID-${id} 商品改价 ${price}Coin 时发生错误: ${e}`);
			return false;
		}
	}

}